// 후보 방을 넣는 화면이에요. 캡처 1장으로 넣거나, 직접 적어서 넣어요(방 이름만 꼭 적으면 돼요).
import type { Metadata } from "next";
import Link from "next/link";
import { NewRoomForm } from "./new-room-form";
import { CaptureRoomButton } from "./capture-room-button";

export const metadata: Metadata = { title: "후보 방 넣기 | 자취방 비교 노트" };

export default function NewRoomPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-6">
      <Link href="/rooms" className="w-fit text-sm opacity-70 underline-offset-4 hover:underline">
        ‹ 내 후보 방
      </Link>
      <div>
        <h1 className="text-2xl font-bold">후보 방 넣기</h1>
        <p className="mt-2 text-sm leading-6 opacity-70">
          캡처 1장으로 넣거나, 직접 적어서 넣어요. 나머지는 알게 될 때 채워요.
        </p>
      </div>
      <CaptureRoomButton />
      <div className="flex items-center gap-3 text-sm opacity-60">
        <span className="h-px flex-1 bg-current opacity-30" />
        직접 적어서 넣기
        <span className="h-px flex-1 bg-current opacity-30" />
      </div>
      <NewRoomForm />
    </main>
  );
}
