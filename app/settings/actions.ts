"use server";

// 설정 화면의 서버 함수예요. 회사 주소 저장(S2), 계정 삭제(S14)
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateWorkAddress } from "@/lib/profile";
import { CAPTURE_BUCKET } from "@/lib/captures";
import { createAdminClient, hasAdminKey } from "@/lib/supabase/admin";

export type WorkAddressState =
  | { status: "idle" }
  | { status: "saved"; savedAt: number }
  | { status: "error"; message: string; value: string };

// 회사 주소 저장·수정: 비었는지, 너무 긴지 확인 → 내 줄에 저장(없으면 만들고, 있으면 고쳐요)
export async function saveWorkAddress(
  _prev: WorkAddressState,
  formData: FormData,
): Promise<WorkAddressState> {
  const raw = String(formData.get("work_address") ?? "");
  const result = validateWorkAddress(raw);
  if (!result.ok) return { status: "error", message: result.error, value: raw };

  // 로그인한 사람인지 서버에서 다시 확인해요. 화면만 믿지 않아요.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  // 한 사람에 한 줄이라, 줄이 있으면 고치고 없으면 만들어요. RLS 때문에 내 줄만 바뀌어요.
  const { error } = await supabase
    .from("profiles")
    .upsert({ user_id: userId, work_address: result.value }, { onConflict: "user_id" });
  if (error) {
    return { status: "error", message: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.", value: raw };
  }

  revalidatePath("/settings");
  revalidatePath("/rooms");
  return { status: "saved", savedAt: Date.now() };
}

// ───────────────────────── 계정 삭제 (S14) ─────────────────────────

export type DeleteAccountState =
  | { status: "idle" }
  | { status: "error"; message: string };

const DELETE_ACCOUNT_FAILED = "계정을 지우지 못했어요. 잠시 뒤에 다시 시도해 주세요.";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

// 저장 공간의 한 폴더 안 이름을 모두 가져와요. (한 번에 100개씩)
// 실패하면 null 을 돌려줘요.
async function listFolder(supabase: ServerClient, folder: string) {
  const names: { name: string; isFolder: boolean }[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.storage
      .from(CAPTURE_BUCKET)
      .list(folder, { limit: 100, offset });
    if (error) return null;
    // 폴더는 id 가 비어 있어요.
    for (const item of data ?? []) names.push({ name: item.name, isFolder: item.id === null });
    if (!data || data.length < 100) return names;
  }
}

// 내 폴더({내 id}/{방 id}/{파일})에 남은 캡처 파일을 모두 지워요.
// 지운 방의 폴더에 남은 파일까지 함께 찾아서 지워요. 다 지우면 true.
async function removeAllMyCaptures(supabase: ServerClient, userId: string) {
  const top = await listFolder(supabase, userId);
  if (top === null) return false;

  const paths: string[] = [];
  for (const item of top) {
    if (!item.isFolder) {
      paths.push(`${userId}/${item.name}`);
      continue;
    }
    const inRoom = await listFolder(supabase, `${userId}/${item.name}`);
    if (inRoom === null) return false;
    for (const file of inRoom) {
      if (!file.isFolder) paths.push(`${userId}/${item.name}/${file.name}`);
    }
  }

  // 저장 공간 규칙 때문에 내 폴더 안 파일만 지워져요.
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from(CAPTURE_BUCKET).remove(paths.slice(i, i + 100));
    if (error) return false;
  }
  return true;
}

// 계정 삭제: 로그인 확인 → 적은 이메일 확인 → 캡처 파일 지우기 → 계정 지우기 → 로그아웃 → / 로 이동
// 계정이 지워지면 rooms, room_captures, capture_reads, profiles, events 줄은 DB가 함께 지워요.
// (각 표를 만들 때 "계정이 지워지면 함께 지움"으로 만들어 두었어요)
export async function deleteAccount(
  _prev: DeleteAccountState,
  formData: FormData,
): Promise<DeleteAccountState> {
  // 지울 계정은 화면이 보낸 값이 아니라, 서버가 확인한 "지금 로그인한 사람"이에요.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  const email = data?.claims?.email;
  if (!userId) redirect("/login");

  // 실수로 지우지 않게, 화면에서 적은 이메일이 내 이메일과 같은지 서버에서도 확인해요.
  const typed = String(formData.get("confirm_email") ?? "").trim().toLowerCase();
  if (!email || typed !== email.toLowerCase()) {
    return { status: "error", message: "이메일이 맞지 않아요. 지금 로그인한 이메일을 그대로 적어 주세요." };
  }

  // 관리자 키가 없으면 계정을 못 지워요. 파일만 지워지고 계정이 남지 않게 먼저 멈춰요.
  if (!hasAdminKey()) {
    console.error("[deleteAccount] SUPABASE_SECRET_KEY 가 없어요");
    return { status: "error", message: DELETE_ACCOUNT_FAILED };
  }

  // ① 캡처 파일 지우기 (한 번 실패하면 한 번 더 해 봐요)
  let removed = await removeAllMyCaptures(supabase, userId);
  if (!removed) removed = await removeAllMyCaptures(supabase, userId);
  if (!removed) {
    console.error("[deleteAccount] 캡처 파일을 다 지우지 못했어요", { userId });
    return { status: "error", message: DELETE_ACCOUNT_FAILED };
  }

  // ② 계정 지우기. 관리자 키는 여기서만, 이 한 사람의 id 로만 써요.
  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  if (error) {
    console.error("[deleteAccount] 계정을 지우지 못했어요", { userId, error: error.message });
    return { status: "error", message: DELETE_ACCOUNT_FAILED };
  }

  // ③ 이 브라우저의 로그인 쿠키도 지워요. (계정이 이미 없어서 서버 쪽 오류는 무시돼요)
  await supabase.auth.signOut({ scope: "local" });

  revalidatePath("/", "layout");
  redirect("/");
}
