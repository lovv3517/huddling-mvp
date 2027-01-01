// 내 후보 방 목록 화면이에요.
// 상태: 빈 목록 / 방 목록 / 20개를 채움(넣기 버튼 막힘)
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ROOM_COLUMNS, ROOM_LIMIT, type Room } from "@/lib/rooms";
import { signOut } from "./actions";
import { RoomCards } from "./room-cards";
import { primaryButtonClass, smallButtonClass } from "./room-form";

export default function RoomsPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 pt-6 pb-26">
      <Suspense fallback={<div className="h-11" />}>
        <AccountBar />
      </Suspense>
      <Suspense fallback={null}>
        <WorkAddressNotice />
      </Suspense>
      <section className="flex flex-col gap-4">
        <h1 className="px-1 text-2xl leading-[1.3] font-bold">내 후보 방</h1>
        <Suspense fallback={<p className="px-1 text-muted">불러오는 중…</p>}>
          <RoomList />
        </Suspense>
      </section>
    </main>
  );
}

async function RoomList() {
  const supabase = await createClient();
  // RLS 때문에 내 방만 읽혀요.
  const { data, error } = await supabase
    .from("rooms")
    .select(ROOM_COLUMNS)
    .order("created_at", { ascending: true });

  if (error) {
    return <p role="alert" className="px-1 text-error">방 목록을 불러오지 못했어요. 새로 고침해 주세요.</p>;
  }

  const rooms = (data ?? []) as Room[];
  if (rooms.length === 0) {
    return (
      <div className="card flex flex-col gap-4">
        <p className="text-center">아직 후보 방이 없어요</p>
        <Link href="/rooms/new" className={primaryButtonClass}>
          후보 방 넣기
        </Link>
      </div>
    );
  }

  const full = rooms.length >= ROOM_LIMIT;

  return (
    <>
      {full ? (
        <div className="flex flex-col gap-2">
          <button type="button" disabled className={primaryButtonClass}>
            후보 방 넣기
          </button>
          <p className="px-1 text-muted">{ROOM_LIMIT}개까지 넣을 수 있어요</p>
        </div>
      ) : (
        <Link href="/rooms/new" className={primaryButtonClass}>
          후보 방 넣기
        </Link>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="px-1 text-muted tabular-nums">
          {rooms.length} / {ROOM_LIMIT}개
        </p>
        {/* 한 표에서 비교하기 (S11) */}
        <Link href="/compare" className={smallButtonClass}>
          비교 표 보기
        </Link>
      </div>
      <RoomCards rooms={rooms} />
    </>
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
      <p className="min-w-0 truncate px-1 text-muted">{claims.email}</p>
      <div className="flex shrink-0 gap-2">
        <Link
          href="/settings"
          className={smallButtonClass}
        >
          설정
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className={smallButtonClass}
          >
            로그아웃
          </button>
        </form>
      </div>
    </header>
  );
}

// 회사 주소가 없으면 위쪽에 안내를 보여 줘요. (S2) 주소가 있으면 아무것도 보이지 않아요.
async function WorkAddressNotice() {
  const supabase = await createClient();
  // RLS 때문에 내 줄만 읽혀요.
  const { data, error } = await supabase.from("profiles").select("work_address").maybeSingle();
  if (error || data?.work_address) return null;

  return (
    <Link
      href="/settings"
      className="card flex items-center justify-between gap-3 py-4"
    >
      <span>회사 주소를 적어 주세요. 한 번만 적으면 돼요.</span>
      <span className="shrink-0 font-semibold">적기 ›</span>
    </Link>
  );
}
