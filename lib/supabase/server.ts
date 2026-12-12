// 서버에서 Supabase를 쓸 때 부르는 함수예요. (서버 컴포넌트, 서버 함수, 라우트 핸들러)
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

export async function createClient() {
  // 로그인 확인 코드가 안에서 '지금 시각'을 써요.
  // Next.js에 "이 부분은 요청마다 새로 계산해요"라고 먼저 알려 줘요.
  await connection();
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // 서버 컴포넌트에서는 쿠키를 바꿀 수 없어요.
            // 로그인 상태 갱신은 proxy.ts가 대신 해 주므로 괜찮아요.
          }
        },
      },
    },
  );
}
