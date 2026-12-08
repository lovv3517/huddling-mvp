// 메일의 로그인 링크를 누르면 이 주소로 돌아와요.
// 링크에 담긴 값으로 로그인을 마치고 /rooms로 보내요.
import { type NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await createClient();

  // 방법 1: 메일 템플릿을 token_hash 방식으로 바꾼 경우 (다른 브라우저에서 열어도 돼요)
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error) return NextResponse.redirect(new URL("/rooms", request.url));
  }
  // 방법 2: Supabase 기본 메일 템플릿인 경우 (메일을 보낸 브라우저에서 열어야 해요)
  else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/rooms", request.url));
  }

  // 링크가 만료됐거나 이미 쓰였으면 로그인 화면에서 다시 받게 해요.
  return NextResponse.redirect(new URL("/login?error=link", request.url));
}
