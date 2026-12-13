// 내 후보 방 목록 화면이에요.
// 상태: 빈 목록 / 방 목록 / 20개를 채움(넣기 버튼 막힘)
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ROOM_COLUMNS, ROOM_LIMIT, formatArea, listPrice, type Room } from "@/lib/rooms";
import { signOut } from "./actions";

const addButtonClass =
  "flex h-12 w-full items-center justify-center rounded-lg bg-foreground px-6 text-base font-semibold text-background sm:w-fit";

export default function RoomsPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-5 py-6">
      <Suspense fallback={<div className="h-10" />}>
        <AccountBar />
      </Suspense>
      <Suspense fallback={null}>
        <WorkAddressNotice />
      </Suspense>
      <section className="flex flex-col gap-5">
        <h1 className="text-2xl font-bold">내 후보 방</h1>
        <Suspense fallback={<p className="text-sm opacity-60">불러오는 중…</p>}>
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
    return <p role="alert" className="text-sm text-red-600">방 목록을 불러오지 못했어요. 새로 고침해 주세요.</p>;
  }

  const rooms = (data ?? []) as Room[];
  const full = rooms.length >= ROOM_LIMIT;

  return (
    <>
      {full ? (
        <div className="flex flex-col gap-2">
          <button type="button" disabled className={`${addButtonClass} opacity-40`}>
            후보 방 넣기
          </button>
          <p className="text-sm opacity-70">{ROOM_LIMIT}개까지 넣을 수 있어요</p>
        </div>
      ) : (
        <Link href="/rooms/new" className={addButtonClass}>
          후보 방 넣기
        </Link>
      )}

      {rooms.length === 0 ? (
        <p className="rounded-xl border border-dashed border-black/15 p-8 text-center text-sm opacity-70 dark:border-white/20">
          아직 후보 방이 없어요
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm opacity-60">
              {rooms.length} / {ROOM_LIMIT}개
            </p>
            {/* 한 표에서 비교하기 (S11) */}
            <Link
              href="/compare"
              className="flex h-10 items-center rounded-lg border border-black/15 px-4 text-sm font-semibold dark:border-white/20"
            >
              비교 표 보기
            </Link>
          </div>
          <ul className="divide-y divide-black/10 border-y border-black/10 dark:divide-white/15 dark:border-white/15">
            {rooms.map((room) => (
              <li key={room.id}>
                <Link
                  href={`/rooms/${room.id}`}
                  className="flex items-center justify-between gap-4 py-4 hover:bg-black/[0.03] dark:hover:bg-white/5"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold">{room.name}</span>
                    {room.area_m2 !== null && (
                      <span className="block text-sm opacity-60">{formatArea(room.area_m2)}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-right text-base tabular-nums">{listPrice(room)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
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
      <p className="min-w-0 truncate text-sm opacity-80">{claims.email}</p>
      <div className="flex shrink-0 gap-2">
        <Link
          href="/settings"
          className="flex h-10 items-center rounded-lg border border-black/15 px-4 text-sm font-medium dark:border-white/20"
        >
          설정
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="h-10 rounded-lg border border-black/15 px-4 text-sm font-medium dark:border-white/20"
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
      className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
    >
      <span>회사 주소를 적어 주세요. 한 번만 적으면 돼요.</span>
      <span className="shrink-0 font-semibold">적기 ›</span>
    </Link>
  );
}
