// 페이지를 열 때마다 먼저 실행돼서, 로그인 상태가 끊기지 않게 새로 고쳐 줘요.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // 로그인 상태를 확인하면서 필요하면 새로 고쳐요. 이 줄을 지우면 안 돼요.
  const { data } = await supabase.auth.getClaims();

  // 로그인 안 한 사람이 /rooms 아래 주소나 /settings, /compare 에 오면 로그인 화면으로 보내요.
  const { pathname } = request.nextUrl;
  const isPrivate = ["/rooms", "/settings", "/compare"].some(
    (base) => pathname === base || pathname.startsWith(`${base}/`),
  );
  if (isPrivate && !data?.claims) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const redirectResponse = NextResponse.redirect(url);
    // 위에서 새로 고친 로그인 쿠키가 있으면 함께 넘겨요.
    response.cookies
      .getAll()
      .forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }

  return response;
}

export const config = {
  // 이미지, 아이콘 같은 파일에는 실행하지 않아요.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
