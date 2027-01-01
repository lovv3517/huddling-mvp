// 한 표에서 비교하기 (S11)
// 상태: 방 0개("먼저 후보 방을 넣어 주세요") / 방 1개 이상(표) / '확인 필요' 값은 분홍 배지
// 방 하나가 한 열이에요. 휴대폰에서는 옆으로 밀어 넘기고, 넓은 화면에서는 나란히 보여요. (decisions 15·16번)
import { Suspense } from "react";
import Link from "next/link";
import { BackLink } from "@/app/back-link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ROOM_COLUMNS, type Room } from "@/lib/rooms";
import { recordEvent } from "@/lib/events";
import { primaryButtonClass } from "../rooms/room-form";
import { CompareTable } from "./compare-table";

export default function ComparePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-5 pt-6 pb-26">
      <BackLink />
      <h1 className="px-1 text-2xl leading-[1.3] font-bold">한 표에서 비교하기</h1>
      <Suspense fallback={<p className="px-1 text-muted">불러오는 중…</p>}>
        <CompareSection />
      </Suspense>
    </main>
  );
}

async function CompareSection() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  // proxy.ts가 먼저 막아 주지만, 한 번 더 확인해요.
  if (!auth?.claims) redirect("/login");

  // RLS 때문에 내 방만 읽혀요. 넣은 순서로 읽고, 순서는 아래에서 비용 순으로 다시 정해요.
  // 동시에 "비교 표를 열었어요" 기록(S13)을 한 줄 남겨요. 실패해도 표는 그대로 보여요.
  const [{ data, error }] = await Promise.all([
    supabase.from("rooms").select(ROOM_COLUMNS).order("created_at", { ascending: true }),
    recordEvent(supabase, "compare_opened"),
  ]);

  if (error) {
    return <p role="alert" className="px-1 text-error">비교 표를 불러오지 못했어요. 새로 고침해 주세요.</p>;
  }

  const rooms = (data ?? []) as Room[];
  if (rooms.length === 0) {
    return (
      <div className="card flex w-full max-w-xl flex-col gap-4">
        <p className="text-center">먼저 후보 방을 넣어 주세요</p>
        <Link
          href="/rooms/new"
          className={primaryButtonClass}
        >
          후보 방 넣기
        </Link>
      </div>
    );
  }

  return <CompareTable rooms={rooms} />;
}
