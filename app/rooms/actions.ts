"use server";

// 내 후보 방 화면의 버튼을 누르면 서버에서 실행되는 함수들이에요.
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  AI_FIELDS,
  ROOM_LIMIT,
  isAiField,
  isRoomId,
  readCommuteValues,
  readFieldCostsValues,
  readFieldMemoValues,
  readFormValues,
  remainingUnconfirmed,
  validateCommute,
  validateFieldCosts,
  validateFieldMemo,
  validateRoom,
  type CommuteFieldErrors,
  type CommuteFormValues,
  type FieldCostsFieldErrors,
  type FieldCostsFormValues,
  type FieldMemoFormValues,
  type RoomFieldErrors,
  type RoomFormValues,
} from "@/lib/rooms";
import {
  CAPTURE_BUCKET,
  CAPTURE_DAILY_LIMIT,
  CAPTURE_LIMIT,
  CAPTURE_MESSAGES,
  koreaTodayStartIso,
} from "@/lib/captures";
import { hasApiKey, readCaptureImage, type CaptureValues } from "@/lib/capture-read";
import { recordEvent, type EventAction } from "@/lib/events";

// 행동 기록 (S13): 응답을 보낸 뒤에 한 줄을 남겨요. 기다리지 않아서 화면이 느려지지 않고,
// 기록에 실패해도 원래 기능에는 영향이 없어요.
function recordAfter(supabase: Awaited<ReturnType<typeof createClient>>, action: EventAction) {
  after(() => recordEvent(supabase, action));
}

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
  recordAfter(supabase, "room_created");

  revalidatePath("/rooms");
  redirect("/rooms");
}

// ---------- 캡처 (S4) ----------
// 이미지 파일은 브라우저가 Supabase 저장 공간에 바로 올려요(서버를 거치면 크기 제한에 걸려요).
// 서버는 ① 올릴 자리를 정해 주고 ② 다 올라간 뒤 방과 캡처 줄을 만들어요.

export type CaptureUploadPlan =
  | { ok: true; roomId: string; path: string }
  | { ok: false; message: string };

export type CaptureDoneResult =
  | { ok: true; roomId: string; captureId: string }
  | { ok: false; message: string };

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

  // 캡처는 한 사람이 하루(한국 시간) 4장까지 올릴 수 있어요. (decisions 13번) DB도 한 번 더 막아요.
  const { count: todayCount, error: todayError } = await supabase
    .from("room_captures")
    .select("id", { count: "exact", head: true })
    .gte("created_at", koreaTodayStartIso());
  if (todayError) return { ok: false, message: CAPTURE_MESSAGES.failed };
  if ((todayCount ?? 0) >= CAPTURE_DAILY_LIMIT) return { ok: false, message: CAPTURE_MESSAGES.daily };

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

  // 하루 4장 한도를 방을 만들기 전에 한 번 더 확인해요. 캡처 없는 빈 방이 생기지 않게요.
  const { count: todayCount } = await supabase
    .from("room_captures")
    .select("id", { count: "exact", head: true })
    .gte("created_at", koreaTodayStartIso());
  if ((todayCount ?? 0) >= CAPTURE_DAILY_LIMIT) {
    await removeUploaded(supabase, path);
    return { ok: false, message: CAPTURE_MESSAGES.daily };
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
  const { data: capture, error } = await supabase
    .from("room_captures")
    .insert({ room_id: roomId, storage_path: path })
    .select("id")
    .single();
  if (error || !capture) {
    await removeUploaded(supabase, path);
    const text = error?.message ?? "";
    if (text.includes("captures_daily_limit")) return { ok: false, message: CAPTURE_MESSAGES.daily };
    return { ok: false, message: text.includes("room_captures_limit") ? CAPTURE_MESSAGES.full : SAVE_FAILED };
  }

  if (isNewRoom) recordAfter(supabase, "room_created");

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { ok: true, roomId, captureId: capture.id };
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

  // 값이 바뀐 칸은 '확인 필요'에서 빼요. (S6) 지금 저장된 값과 비교해야 해서 먼저 읽어요.
  const { data: before } = await supabase
    .from("rooms")
    .select(AI_FIELDS.join(", ") + ", unconfirmed_fields")
    .eq("id", roomId)
    .maybeSingle();
  if (!before) {
    return { status: "error", message: "방을 찾을 수 없어요", values };
  }
  const unconfirmed_fields = remainingUnconfirmed(
    before as unknown as Record<string, unknown> & { unconfirmed_fields: string[] },
    result.input,
  );

  const { data, error } = await supabase
    .from("rooms")
    .update({ ...result.input, unconfirmed_fields })
    .eq("id", roomId)
    .select("id");

  if (error) {
    return { status: "error", message: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.", values };
  }
  if (!data || data.length === 0) {
    return { status: "error", message: "방을 찾을 수 없어요", values };
  }

  recordAfter(supabase, "room_updated");

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { status: "saved", savedAt: Date.now() };
}

// ---------- AI가 캡처 읽기 (S5) ----------
// 캡처를 올린 직후 방 화면이 이 함수를 불러요.
// 상태: 읽음(채운 칸 이름) / 읽지 못함 / 오늘 한도 넘음 / 오류
export type CaptureReadState =
  | { status: "filled"; fields: string[] }
  | { status: "nothing_new" } // 읽었지만 채울 빈 칸이 없었어요
  | { status: "unreadable" }
  | { status: "limit" }
  | { status: "failed" };

export async function readCaptureFields(roomId: string, captureId: string): Promise<CaptureReadState> {
  const { supabase } = await requireUserId();
  if (!isRoomId(roomId) || !isRoomId(captureId)) return { status: "failed" };

  // 내 캡처이고 이 방에 붙은 캡처인지 확인해요(RLS 때문에 남의 캡처는 안 읽혀요).
  const { data: capture } = await supabase
    .from("room_captures")
    .select("storage_path")
    .eq("id", captureId)
    .eq("room_id", roomId)
    .maybeSingle();
  if (!capture) return { status: "failed" };

  // 서버에 API 키가 없으면 한도를 쓰지 않고 바로 "직접 적어 주세요"로 안내해요.
  if (!hasApiKey()) {
    console.error("[capture-read] ANTHROPIC_API_KEY가 없어요");
    return { status: "failed" };
  }

  // 하루 4장 한도: 한 줄을 남겨 보고, 5번째면 DB가 거절해요. (decisions 13번)
  const { error: limitError } = await supabase.from("capture_reads").insert({});
  if (limitError) {
    return limitError.message.includes("capture_reads_limit") ? { status: "limit" } : { status: "failed" };
  }

  const { data: file, error: downloadError } = await supabase.storage
    .from(CAPTURE_BUCKET)
    .download(capture.storage_path);
  if (downloadError || !file) return { status: "failed" };

  const read = await readCaptureImage(await file.arrayBuffer());
  if (!read.ok) return { status: "failed" };
  const readFields = Object.keys(read.values) as (keyof CaptureValues)[];
  if (readFields.length === 0) return { status: "unreadable" };

  // 이미 적혀 있는 칸은 그대로 두고, 빈 칸만 채워요. 채운 칸은 '확인 필요' 목록에 넣어요.
  const { data: room } = await supabase
    .from("rooms")
    .select(AI_FIELDS.join(", ") + ", unconfirmed_fields")
    .eq("id", roomId)
    .maybeSingle();
  if (!room) return { status: "failed" };
  const current = room as unknown as Record<string, unknown> & { unconfirmed_fields: string[] };

  const update: Record<string, unknown> = {};
  const filled: string[] = [];
  for (const field of readFields) {
    if (current[field] === null) {
      update[field] = read.values[field];
      filled.push(field);
    }
  }
  if (filled.length === 0) return { status: "nothing_new" };
  update.unconfirmed_fields = Array.from(new Set([...current.unconfirmed_fields, ...filled]));

  const { error: updateError } = await supabase.from("rooms").update(update).eq("id", roomId);
  if (updateError) return { status: "failed" };

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { status: "filled", fields: filled };
}

// ---------- 읽은 숫자 확인하기 (S6) ----------
// "맞아요" / "모두 맞아요" 버튼이 불러요. 내 방일 때만 바뀌어요(RLS).
export type ConfirmResult = { ok: true } | { ok: false; message: string };

const CONFIRM_FAILED = "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.";

// "맞아요": 그 칸 하나만 '확인 필요' 목록에서 빼요.
export async function confirmRoomField(roomId: string, field: string): Promise<ConfirmResult> {
  if (!isRoomId(roomId) || !isAiField(field)) return { ok: false, message: CONFIRM_FAILED };
  const supabase = await requireUser();

  const { data: room } = await supabase
    .from("rooms")
    .select("unconfirmed_fields")
    .eq("id", roomId)
    .maybeSingle();
  if (!room) return { ok: false, message: "방을 찾을 수 없어요" };

  const next = (room.unconfirmed_fields as string[]).filter((f) => f !== field);
  const { data, error } = await supabase
    .from("rooms")
    .update({ unconfirmed_fields: next })
    .eq("id", roomId)
    .select("id");
  if (error) return { ok: false, message: CONFIRM_FAILED };
  if (!data || data.length === 0) return { ok: false, message: "방을 찾을 수 없어요" };

  recordAfter(supabase, "room_updated");

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { ok: true };
}

// "모두 맞아요": '확인 필요' 목록을 비워요.
export async function confirmAllRoomFields(roomId: string): Promise<ConfirmResult> {
  if (!isRoomId(roomId)) return { ok: false, message: CONFIRM_FAILED };
  const supabase = await requireUser();

  const { data, error } = await supabase
    .from("rooms")
    .update({ unconfirmed_fields: [] })
    .eq("id", roomId)
    .select("id");
  if (error) return { ok: false, message: CONFIRM_FAILED };
  if (!data || data.length === 0) return { ok: false, message: "방을 찾을 수 없어요" };

  recordAfter(supabase, "room_updated");

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { ok: true };
}

// ---------- 출퇴근 시간 적기 (S7) ----------
// 출퇴근 칸의 "저장하기"가 불러요. 0 이상 숫자인지 확인하고, 내 방일 때만 바뀌어요(RLS).
export type CommuteFormState =
  | { status: "idle" }
  | { status: "saved"; savedAt: number }
  | {
      status: "error";
      message?: string;
      fieldErrors?: CommuteFieldErrors;
      values: CommuteFormValues;
    };

export async function updateCommute(
  roomId: string,
  _prev: CommuteFormState,
  formData: FormData,
): Promise<CommuteFormState> {
  const values = readCommuteValues(formData);
  if (!isRoomId(roomId)) {
    return { status: "error", message: "방을 찾을 수 없어요", values };
  }
  const result = validateCommute(values);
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

  recordAfter(supabase, "room_updated");

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { status: "saved", savedAt: Date.now() };
}

// ---------- 현장에서 관리비와 포함 항목 적기 (S9) ----------
// "현장에서 들은 것" 칸의 "저장하기"가 불러요. 금액이 0 이상 숫자인지 확인하고, 내 방일 때만 바뀌어요(RLS).
export type FieldCostsFormState =
  | { status: "idle" }
  | { status: "saved"; savedAt: number }
  | {
      status: "error";
      message?: string;
      fieldErrors?: FieldCostsFieldErrors;
      values: FieldCostsFormValues;
    };

export async function updateFieldCosts(
  roomId: string,
  _prev: FieldCostsFormState,
  formData: FormData,
): Promise<FieldCostsFormState> {
  const values = readFieldCostsValues(formData);
  if (!isRoomId(roomId)) {
    return { status: "error", message: "방을 찾을 수 없어요", values };
  }

  const supabase = await requireUser();

  // 전세 방인지, 관리비가 '확인 필요'인지 알아야 해서 먼저 읽어요.
  const { data: before } = await supabase
    .from("rooms")
    .select("contract_type, maintenance_fee, unconfirmed_fields")
    .eq("id", roomId)
    .maybeSingle();
  if (!before) {
    return { status: "error", message: "방을 찾을 수 없어요", values };
  }

  const result = validateFieldCosts(values, before.contract_type === "jeonse");
  if (!result.ok) {
    return { status: "error", fieldErrors: result.errors, values };
  }

  // 관리비 값을 바꿨으면 사용자가 직접 확인한 것으로 보고 '확인 필요'에서 빼요. (S6과 같은 규칙)
  const unconfirmed = before.unconfirmed_fields as string[];
  const update: Record<string, unknown> = { ...result.input };
  if (before.maintenance_fee !== result.input.maintenance_fee && unconfirmed.includes("maintenance_fee")) {
    update.unconfirmed_fields = unconfirmed.filter((f) => f !== "maintenance_fee");
  }

  const { data, error } = await supabase
    .from("rooms")
    .update(update)
    .eq("id", roomId)
    .select("id");
  if (error) {
    return { status: "error", message: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.", values };
  }
  if (!data || data.length === 0) {
    return { status: "error", message: "방을 찾을 수 없어요", values };
  }

  recordAfter(supabase, "field_note_written");

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { status: "saved", savedAt: Date.now() };
}

// ---------- 현장 메모 (S10) ----------
// 태그 4개(좋음·보통·나쁨 또는 비어 있음)와 자유 글(1,000자까지)을 저장해요.
// RLS 때문에 남의 방은 고쳐지지 않아요.

export type FieldMemoFormState =
  | { status: "idle" }
  | { status: "saved"; savedAt: number }
  | { status: "error"; message: string; values: FieldMemoFormValues };

export async function updateFieldMemo(
  roomId: string,
  _prev: FieldMemoFormState,
  formData: FormData,
): Promise<FieldMemoFormState> {
  const values = readFieldMemoValues(formData);
  if (!isRoomId(roomId)) {
    return { status: "error", message: "방을 찾을 수 없어요", values };
  }

  const supabase = await requireUser();

  const result = validateFieldMemo(values);
  if (!result.ok) {
    return { status: "error", message: result.message, values };
  }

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

  recordAfter(supabase, "field_note_written");

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${roomId}`);
  return { status: "saved", savedAt: Date.now() };
}

// ---------- 방 지우기 (S12) ----------
// "정말 지울까요?"에서 "지우기"를 누르면 불러요. 되돌릴 수 없어요. (decisions 4번)
// 순서: ① 지울 캡처 파일 위치를 모아 두기 → ② 방 줄 지우기(캡처 줄은 DB가 함께 지워요)
//       → ③ 저장 공간에서 캡처 파일 지우기 → /rooms
// 방 줄을 먼저 지워서, 중간에 실패해도 "캡처만 깨진 방"이 남지 않게 해요.
// AI 읽기 기록(capture_reads)은 하루 한도를 세는 데 써서 지우지 않아요. (decisions 13번)
export type DeleteRoomState = { status: "idle" } | { status: "error"; message: string };

const DELETE_FAILED = "지우지 못했어요. 잠시 뒤에 다시 시도해 주세요.";

type Supabase = Awaited<ReturnType<typeof createClient>>;

// 그 방 폴더(`{내 user_id}/{room_id}`)에 있는 파일 위치를 모두 모아요.
async function listRoomFolder(supabase: Supabase, folder: string) {
  const { data, error } = await supabase.storage.from(CAPTURE_BUCKET).list(folder, { limit: 1000 });
  if (error) return null;
  return (data ?? []).filter((file) => file.id).map((file) => `${folder}/${file.name}`); // id가 없는 건 폴더예요
}

export async function deleteRoom(roomId: string): Promise<DeleteRoomState> {
  if (!isRoomId(roomId)) return { status: "error", message: "방을 찾을 수 없어요" };
  const { supabase, userId } = await requireUserId();

  // ① 지울 파일: 캡처 줄에 적힌 파일 + 그 방 폴더에 남은 파일(올리다 멈춘 파일 등)
  //    방 줄을 지우면 캡처 줄도 사라지니, 먼저 모아 둬요. 남의 방이면 RLS 때문에 0줄이에요.
  const { data: rows, error: rowsError } = await supabase
    .from("room_captures")
    .select("storage_path")
    .eq("room_id", roomId);
  if (rowsError) return { status: "error", message: DELETE_FAILED };
  const paths = new Set<string>((rows ?? []).map((row) => row.storage_path));

  // ② 방 줄 지우기. 내 방일 때만 지워져요(RLS). 남의 방이거나 없는 방이면 0줄이에요.
  const { data: deleted, error } = await supabase
    .from("rooms")
    .delete()
    .eq("id", roomId)
    .select("id");
  if (error) return { status: "error", message: DELETE_FAILED };
  if (!deleted || deleted.length === 0) return { status: "error", message: "방을 찾을 수 없어요" };

  // ③ 저장 공간에서 파일 지우기. 폴더는 내 폴더 안의 그 방 폴더예요(저장 공간 규칙도 내 폴더만 지우게 해요).
  //    한 번 실패하면 한 번 더 해 봐요. 그래도 남으면 기록만 남겨요(남은 파일은 나만 볼 수 있는 비공개예요).
  const folder = `${userId}/${roomId}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const inFolder = await listRoomFolder(supabase, folder);
    for (const path of inFolder ?? []) paths.add(path);
    if (paths.size === 0 && inFolder !== null) break;
    const { error: removeError } =
      paths.size > 0 ? await supabase.storage.from(CAPTURE_BUCKET).remove([...paths]) : { error: null };
    if (!removeError && inFolder !== null) break;
    if (attempt === 1) console.error("[deleteRoom] 캡처 파일을 다 지우지 못했어요", { roomId, removeError });
  }

  revalidatePath("/rooms");
  revalidatePath("/compare");
  revalidatePath(`/rooms/${roomId}`);
  redirect("/rooms");
}
