"use client";

// "캡처로 넣기": 캡처 1장을 고르면 새 방이 하나 생기고 그 방 화면이 열려요.
// 상태: 고르기 전 / 올리는 중 / 오류(10MB 넘음, 이미지가 아님) / 완료 → /rooms/[id]
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { CAPTURE_ACCEPT } from "@/lib/captures";
import { useCaptureUpload } from "../use-capture-upload";
import { primaryButtonClass } from "../room-form";

export function CaptureRoomButton() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  // 다 올라가면 방 화면을 열고, 그 화면에서 AI가 캡처를 읽기 시작해요(?read=캡처 id). (S5)
  const { upload, pending, error } = useCaptureUpload((roomId, captureId) => {
    router.push(`/rooms/${roomId}?read=${captureId}`);
  });

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-black/15 p-4 dark:border-white/20">
      <div>
        <h2 className="text-base font-semibold">캡처로 넣기</h2>
        <p className="mt-1 text-sm leading-6 opacity-70">
          부동산 앱에서 찍은 방 화면 1장으로 새 방을 만들어요. 10MB까지 올릴 수 있어요.
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={CAPTURE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // 같은 파일을 다시 골라도 동작하게요
          if (file) upload(file);
        }}
      />
      <button
        type="button"
        disabled={pending}
        onClick={() => inputRef.current?.click()}
        className={primaryButtonClass}
      >
        {pending ? "올리는 중…" : "캡처 고르기"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
