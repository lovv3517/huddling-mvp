// 내 후보 방 화면이에요. 지금은 비어 있고, 다음 슬라이스(S3)에서 채워요.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export default function RoomsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-5 py-8">
      <Suspense fallback={<div className="h-10" />}>
        <AccountBar />
      </Suspense>
      <section>
        <h1 className="text-2xl font-bold">내 후보 방</h1>
        <p className="mt-6 rounded-xl border border-dashed border-black/15 p-8 text-center text-sm opacity-70 dark:border-white/20">
          아직 넣은 방이 없어요.
        </p>
      </section>
    </main>
  );
}

// 내 이메일과 로그아웃 버튼이에요.
async function AccountBar() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  // proxy.ts가 먼저 막아 주지만, 한 번 더 확인해요.
  if (!claims) redirect("/login");

  return (
    <header className="flex items-center justify-between gap-3">
      <p className="min-w-0 truncate text-sm opacity-80">{claims.email}</p>
      <form action={signOut}>
        <button
          type="submit"
          className="h-10 shrink-0 rounded-lg border border-black/15 px-4 text-sm font-medium dark:border-white/20"
        >
          로그아웃
        </button>
      </form>
    </header>
  );
}
