// 후보 방 하나를 보고 고치는 화면이에요.
// 남의 방이거나 없는 방이면 RLS 때문에 읽히지 않아서 "방을 찾을 수 없어요"가 보여요.
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ROOM_COLUMNS, isRoomId, type Room } from "@/lib/rooms";
import type { Profile } from "@/lib/profile";
import { CAPTURE_BUCKET, CAPTURE_URL_SECONDS, type Capture } from "@/lib/captures";
import { RoomEditor } from "./room-editor";
import { CaptureGallery } from "./capture-gallery";
import { CaptureReader } from "./capture-reader";
import { DeleteRoomSection } from "./delete-room-section";

// AI가 캡처를 읽는 데 몇 초~수십 초 걸릴 수 있어서, 이 화면의 서버 함수 시간을 넉넉히 둬요. (S5)
export const maxDuration = 60;

export default function RoomPage({ params }: PageProps<"/rooms/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-6 lg:max-w-5xl">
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

  // 캡처는 비공개 저장 공간에 있어서, 잠깐(1시간)만 열리는 주소를 만들어 보여 줘요.
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("room_captures")
    .select("id, storage_path")
    .eq("room_id", room.id)
    .order("created_at", { ascending: true });
  let captures: Capture[] = (rows ?? []).map((row) => ({ id: row.id, url: null }));
  if (rows && rows.length > 0) {
    const { data: signed } = await supabase.storage
      .from(CAPTURE_BUCKET)
      .createSignedUrls(
        rows.map((row) => row.storage_path),
        CAPTURE_URL_SECONDS,
      );
    const urlByPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
    captures = rows.map((row) => ({ id: row.id, url: urlByPath.get(row.storage_path) ?? null }));
  }

  // 회사 주소 (S2). RLS 때문에 내 줄만 읽혀요. 아직 안 적었으면 줄이 없어서 null이에요. (S8)
  const { data: profile } = await supabase
    .from("profiles")
    .select("work_address")
    .maybeSingle<Pick<Profile, "work_address">>();

  return (
    <>
      <RoomEditor
        room={room}
        workAddress={profile?.work_address ?? null}
        readStatus={<CaptureReader roomId={room.id} />}
        captureSection={<CaptureGallery roomId={room.id} captures={captures} />}
      />
      {/* 방 지우기 (S12) */}
      <DeleteRoomSection roomId={room.id} roomName={room.name} />
    </>
  );
}
