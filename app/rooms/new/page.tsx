// 후보 방을 넣는 화면이에요. 캡처 1장으로 넣거나, 직접 적어서 넣어요(방 이름만 꼭 적으면 돼요).
import type { Metadata } from "next";
import { BackLink } from "@/app/back-link";
import { NewRoomForm } from "./new-room-form";
import { CaptureRoomButton } from "./capture-room-button";

export const metadata: Metadata = { title: "후보 방 넣기 | 자취방 비교 노트" };

export default function NewRoomPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-5 pt-6 pb-26">
      <BackLink />
      <div className="px-1 pb-2">
        <h1 className="text-2xl leading-[1.3] font-bold">후보 방 넣기</h1>
        <p className="mt-2 text-muted">
          캡처 1장으로 넣거나, 직접 적어서 넣어요. 나머지는 알게 될 때 채워요.
        </p>
      </div>
      <CaptureRoomButton />
      <section aria-labelledby="new-room-form-title" className="card flex flex-col gap-4">
        <h2 id="new-room-form-title" className="text-lg font-semibold">
          직접 적어서 넣기
        </h2>
        <NewRoomForm />
      </section>
    </main>
  );
}
