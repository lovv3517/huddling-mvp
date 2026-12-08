"use server";

// 로그인 화면에서 "로그인 링크 받기"를 누르면 서버에서 실행돼요.
// Supabase에 "이 이메일로 로그인 링크를 보내 줘"라고 부탁해요.
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type LoginState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string; email: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendLoginLink(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();

  if (!EMAIL_PATTERN.test(email)) {
    return {
      status: "error",
      message: "이메일 주소를 다시 확인해 주세요. 예) name@example.com",
      email,
    };
  }

  // 메일 링크를 누르면 돌아올 주소예요. 지금 열려 있는 사이트 주소를 그대로 써요.
  // (내 컴퓨터에서는 localhost, 배포하면 Vercel 주소)
  const headerList = await headers();
  const origin =
    headerList.get("origin") ??
    `${headerList.get("x-forwarded-proto") ?? "http"}://${headerList.get("host")}`;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });

  if (error) {
    const tooOften =
      error.status === 429 ||
      error.code === "over_email_send_rate_limit" ||
      error.code === "over_request_rate_limit";
    return {
      status: "error",
      message: tooOften
        ? "메일을 너무 자주 보냈어요. 잠시 뒤에 다시 시도해 주세요."
        : "메일을 보내지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
      email,
    };
  }

  return { status: "sent", email };
}
