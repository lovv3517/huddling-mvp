// 로그인 화면이에요. 이메일을 적으면 로그인 링크를 메일로 보내요.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 break-keep px-5 py-10">
      <div className="px-1">
        <h1 className="text-2xl leading-[1.3] font-bold">로그인</h1>
        <p className="mt-2 text-muted">
          이메일을 적으면 로그인 링크를 보내 드려요. 비밀번호는 없어요.
        </p>
      </div>
      <Suspense fallback={<p className="card min-h-47 text-muted">불러오는 중…</p>}>
        <LoginFormSection searchParams={searchParams} />
      </Suspense>
      <p className="text-center text-sm text-muted">
        <Link href="/privacy" className="underline underline-offset-4">
          개인정보 처리방침
        </Link>
      </p>
    </main>
  );
}

async function LoginFormSection({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  // 이미 로그인한 사람은 바로 내 후보 방으로 보내요.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect("/rooms");

  // 메일 링크가 만료됐으면 /login?error=link 로 돌아와요.
  const { error } = await searchParams;
  return <LoginForm linkError={error === "link"} />;
}
