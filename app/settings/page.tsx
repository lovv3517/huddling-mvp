// 설정 화면이에요. 지금은 회사 주소 하나만 있어요. (S2)
// 계정 삭제(S14)는 나중에 이 화면에 붙여요.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/profile";
import { WorkAddressForm } from "./work-address-form";

export default function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-6">
      <Link href="/rooms" className="w-fit text-sm opacity-70 underline-offset-4 hover:underline">
        ‹ 내 후보 방
      </Link>
      <h1 className="text-2xl font-bold">설정</h1>
      <section
        aria-labelledby="work-address-title"
        className="flex flex-col gap-3 rounded-xl border border-black/10 p-4 dark:border-white/15"
      >
        <h2 id="work-address-title" className="text-base font-semibold">
          회사 주소
        </h2>
        <Suspense fallback={<p className="text-sm opacity-60">불러오는 중…</p>}>
          <WorkAddress />
        </Suspense>
      </section>
    </main>
  );
}

async function WorkAddress() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  // proxy.ts가 먼저 막아 주지만, 한 번 더 확인해요.
  if (!auth?.claims) redirect("/login");

  // RLS 때문에 내 줄만 읽혀요. 아직 한 번도 안 적었으면 줄이 없어요.
  const { data, error } = await supabase
    .from("profiles")
    .select("work_address")
    .maybeSingle<Pick<Profile, "work_address">>();

  if (error) {
    return (
      <p role="alert" className="text-sm text-red-600">
        회사 주소를 불러오지 못했어요. 새로 고침해 주세요.
      </p>
    );
  }

  return <WorkAddressForm address={data?.work_address ?? null} />;
}
