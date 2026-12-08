// 첫 화면(서비스 소개 한 장)이에요. 로그인 없이 누구나 볼 수 있어요. (decisions 1번)
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const buttonClass =
  "flex h-12 items-center justify-center rounded-lg bg-foreground px-6 text-base font-semibold text-background sm:w-fit";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-5 py-12">
      <h1 className="text-3xl font-bold leading-tight">자취방 비교 노트</h1>
      <p className="text-base leading-7 opacity-80">
        보러 다니는 후보 방의 월세, 관리비, 출퇴근 시간, 현장 메모를 한 곳에
        적고, 한 달 실제 비용을 한 표에서 나란히 비교해요.
      </p>
      {/* 로그인 상태를 확인하는 동안에는 /login으로 가는 버튼을 먼저 보여 줘요. */}
      <Suspense
        fallback={
          <Link href="/login" className={buttonClass}>
            후보 방 넣기
          </Link>
        }
      >
        <StartButton />
      </Suspense>
    </main>
  );
}

// 로그인 상태면 "후보 방 넣기"가 /rooms로, 아니면 /login으로 가요.
async function StartButton() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const href = data?.claims ? "/rooms" : "/login";

  return (
    <Link href={href} className={buttonClass}>
      후보 방 넣기
    </Link>
  );
}
