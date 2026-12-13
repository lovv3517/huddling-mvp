"use server";

// 내 후보 방 화면의 버튼을 누르면 서버에서 실행되는 함수들이에요.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ROOM_LIMIT,
  isRoomId,
  readFormValues,
  validateRoom,
  type RoomFieldErrors,
  type RoomFormValues,
} from "@/lib/rooms";
import { CAPTURE_BUCKET, CAPTURE_LIMIT, CAPTURE_MESSAGES } from "@/lib/captures";

export type RoomFormState =
  | { status: "idle" }
  | { status: "saved"; savedAt: number }
  | {
      status: "error";
      message?: string;
      fieldErrors?: RoomFieldErrors;
      values: RoomFormValues;
    };

// "로그아웃" 버튼
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// 로그인한 사람인지 서버에서 다시 확인해요. 화면만 믿지 않아요.
async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return supabase;
}

// 방 만들기: 이름 확인 → 20개 한도 확인 → 저장 → 목록으로
export async function createRoom(
  _prev: RoomFormState,
  formData: FormData,
): Promise<RoomFormState> {
  const values = readFormValues(formData);
  const result = validateRoom(values);
  if (!result.ok) {
    return { status: "error", fieldErrors: result.errors, values };
  }

  const supabase = await requireUser();

  // RLS 때문에 내 방만 세어져요.
  const { count, error: countError } = await supabase
    .from("rooms")
    .select("id", { count: "exact", head: true });
  if (countError) {
    return { status: "error", message: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.", values };
  }
  if ((count ?? 0) >= ROOM_LIMIT) {
    return { status: "error", message: `${ROOM_LIMIT}개까지 넣을 수 있어요`, values };
  }

  // user_id는 DB가 로그인한 사람으로 채워요.
  const { error } = await supabase.from("rooms").insert(result.input);
  if (error) {
    return { status: "error", message: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.", values };
  }

  revalidatePath("/rooms");
  redirect("/rooms");
}

// ---------- 캡처 (S4) ----------
// 이미지 파일은 브라우저가 Supabase 저장 공간에 바로 올려요(서버를 거치면 크기 제한에 걸려요).
// 서버는 ① 올릴 자리를 정해 주고 ② 다 올라간 뒤 방과 캡처 줄을 만들어요.

export type CaptureUploadPlan =
  | { ok: true; roomId: string; path: string }
  | { ok: false; message: string };

export type CaptureDoneResult = { ok: true; roomId: string } | { ok: false; message: string };

const SAVE_FAILED = "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.";

async function requireUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");
  return { supabase, userId };
}

// 파일 위치는 꼭 `{내 user_id}/{room_id}/{파일 id}` 모양이어야 해요.
function isOwnCapturePath(path: string, userId: string, roomId: string) {
  const [owner, room, file, ...rest] = path.split("/");
  return owner === userId && room === roomId && isRoomId(file ?? "") && rest.length === 0;
}

// ① 올릴 자리 정하기. roomId가 없으면 새 방을 만들 자리예요.
export async function planCaptureUpload(roomId?: string): Promise<CaptureUploadPlan> {
  const { supabase, userId } = await requireUserId();

  if (roomId === undefined) {
    // 캡처 1장 = 새 방 1개. 방 20개 한도를 먼저 확인해요. (decisions 10·11번)
    const { count, error } = await supabase
      .from("rooms")
      .select("id", { count: "exact", head: true });
    if (error) return { ok: false, message: CAPTURE_MESSAGES.failed };
    if ((count ?? 0) >= ROOM_LIMIT) {
      return { ok: false, message: `${ROOM_LIMIT}개까지 넣을 수 있어요` };
    }
    const newRoomId = crypto.randomUUID();
    return { ok: true, roomId: newRoomId, path: `${userId}/${newRoomId}/${crypto.randomUUID()}` };
  }

  if (!isRoomId(roomId)) return { ok: false, message: "방을 찾을 수 없어요" };
  const { data: room } = await supabase.from("rooms").select("id").eq("id", roomId).maybeSingle();
  if (!room) return { ok: false, message: "방을 찾을 수 없어요" };

  const { count, error } = await supabase
    .from("room_captures")
    .select("id", { count: "exact", head: true })
    .eq("room_id", roomId);
  if (error) return { ok: false, message: CAPTURE_MESSAGES.failed };
  if ((count ?? 0) >= CAPTURE_LIMIT) return { ok: false, message: CAPTURE_MESSAGES.full };

  return { ok: true, roomId, path: `${userId}/${roomId}/${crypto.randomUUID()}` };
}

// 실패하면 이미 올라간 파일을 치워요. 주인 없는 파일이 남지 않게요.
async function removeUploaded(supabase: Awaited<ReturnType<typeof createClient>>, path: string) {
  await supabase.storage.from(CAPTURE_BUCKET).remove([path]);
}

async function uploadedFileExists(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string,
) {
  try {
    const { data } = await supabase.storage.from(CAPTURE_BUCKET).exists(path);
    return data === true;
  } catch {
    return false;
  }
}

// 이름 "캡처한 방 N": 이미 있는 "캡처한 방 N" 중 가장 큰 번호 + 1
async function nextCaptureRoomName(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.from("rooms").select("name").like("name", "캡처한 방 %");
  const numbers = (data ?? [])
    .map((r) => /^캡처한 방 (\d+)$/.exec(r.name)?.[1])
    .filter((n): n is string => n !== undefined)
    .map(Number);
  return `캡처한 방 ${numbers.length > 0 ? Math.max(...numbers) + 1 : 1}`;
}

// ② 다 올라간 뒤: 새 방이면 방을 만들고, 캡처 줄을 붙여요.
export async function finishCaptureUpload(
  roomId: string,
  path: string,
  isNewRoom: boolean,
): Promise<CaptureDoneResult> {
  const { supabase, userId } = await requireUserId();

  if (!isRoomId(roomId) || !isOwnCapturePath(path, userId, roomId)) {
    return { ok: false, message: CAPTURE_MESSAGES.failed };
  }
  if (!(await uploadedFileExists(supabase, path))) {
    return { ok: false, message: CAPTURE_MESSAGES.failed };
  }

  if (isNewRoom) {
    const { count } = await supabase
      .from("rooms")
      .select("id", { count: "exact", head: true });
    if ((count ?? 0) >= ROOM_LIMIT) {
      await removeUploaded(supabase, path);
      return { ok: false, message: `${ROOM_LIMIT}개까지 넣을 수 있어요` };
    }
    const name = await nextCaptureRoomName(supabase);
    const { error } = await supabase.from("rooms").insert({ id: roomId, name });
    if (error) {
      await removeUploaded(supabase, path);
      return { ok: false, message: SAVE_FAILED };
    }
  }

  // 방마다 3장 한도는 DB가 한 번 더 막아요(room_captures_limit).
  const { error } = await supabase.from("room_captures").insert({ room_id: roomId, storage_path: path });
  if (error) {
    await removeUploaded(supabase, path);
    const full = error.message.includes("room_captures_limit");
    return { ok: false, message: full ? CAPTURE_MESSAGES.full : SAVE_FAILED };
  }

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { ok: true, roomId };
}

// 방 고치기: 내 방일 때만 고쳐져요(RLS). 남의 방이면 0줄이 바뀌어요.
export async function updateRoom(
  roomId: string,
  _prev: RoomFormState,
  formData: FormData,
): Promise<RoomFormState> {
  const values = readFormValues(formData);
  if (!isRoomId(roomId)) {
    return { status: "error", message: "방을 찾을 수 없어요", values };
  }
  const result = validateRoom(values);
  if (!result.ok) {
    return { status: "error", fieldErrors: result.errors, values };
  }

  const supabase = await requireUser();
  const { data, error } = await supabase
    .from("rooms")
    .update(result.input)
    .eq("id", roomId)
    .select("id");

  if (error) {
    return { status: "error", message: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.", values };
  }
  if (!data || data.length === 0) {
    return { status: "error", message: "방을 찾을 수 없어요", values };
  }

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { status: "saved", savedAt: Date.now() };
}
