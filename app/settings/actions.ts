"use server";

// 설정 화면의 "저장하기"를 누르면 서버에서 실행돼요. (S2)
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateWorkAddress } from "@/lib/profile";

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
