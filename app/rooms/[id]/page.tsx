// 후보 방 하나를 보고 고치는 화면이에요.
// 남의 방이거나 없는 방이면 RLS 때문에 읽히지 않아서 "방을 찾을 수 없어요"가 보여요.
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ROOM_COLUMNS, isRoomId, type Room } from "@/lib/rooms";
import { RoomEditor } from "./room-editor";

export default function RoomPage({ params }: PageProps<"/rooms/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-6">
      <Link href="/rooms" className="w-fit text-sm opacity-70 underline-offset-4 hover:underline">
        ‹ 내 후보 방
      </Link>
      <Suspense fallback={<p className="text-sm opacity-60">불러오는 중…</p>}>
        <RoomSection params={params} />
      </Suspense>
    </main>
  );
}

async function RoomSection({ params }: Pick<PageProps<"/rooms/[id]">, "params">) {
  const { id } = await params;

  let room: Room | null = null;
  if (isRoomId(id)) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("rooms")
      .select(ROOM_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    room = data as Room | null;
  }

  if (!room) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-dashed border-black/15 p-8 text-center dark:border-white/20">
        <p className="text-lg font-semibold">방을 찾을 수 없어요</p>
        <p className="text-sm opacity-70">주소가 맞는지 확인하거나, 내 후보 방 목록에서 다시 골라 주세요.</p>
      </div>
    );
  }

  return <RoomEditor room={room} />;
}
