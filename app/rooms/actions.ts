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
