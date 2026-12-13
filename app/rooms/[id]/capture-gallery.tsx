"use client";

// 방 화면의 캡처 칸이에요.
// 상태: 캡처 없음 / 1~2장(추가 버튼 있음) / 3장(추가 버튼 막힘)
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { CAPTURE_ACCEPT, CAPTURE_LIMIT, type Capture } from "@/lib/captures";
import { useCaptureUpload } from "../use-capture-upload";
import { secondaryButtonClass } from "../room-form";

export function CaptureGallery({ roomId, captures }: { roomId: string; captures: Capture[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  // 추가한 캡처도 AI가 읽어요. 주소에 ?read=캡처 id 를 붙이면 화면 위쪽에서 읽기 시작해요. (S5)
  const { upload, pending, error } = useCaptureUpload(
    (_roomId, captureId) => router.replace(`/rooms/${roomId}?read=${captureId}`, { scroll: false }),
    roomId,
  );
  const full = captures.length >= CAPTURE_LIMIT;

  return (
    <section aria-labelledby="captures-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="captures-title" className="text-base font-semibold">
          캡처
        </h2>
        <p className="text-sm tabular-nums opacity-60">
          {captures.length} / {CAPTURE_LIMIT}장
        </p>
      </div>

      {captures.length === 0 ? (
        <p className="rounded-xl border border-dashed border-black/15 p-6 text-center text-sm opacity-70 dark:border-white/20">
          아직 캡처가 없어요
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {captures.map((capture, i) => (
            <li key={capture.id}>
              {capture.url ? (
                <a
                  href={capture.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block aspect-[3/5] overflow-hidden rounded-lg border border-black/10 bg-black/5 dark:border-white/15 dark:bg-white/5"
                >
                  {/* 잠깐만 열리는 주소(서명된 주소)라서 Next 이미지 최적화를 거치지 않아요. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={capture.url}
                    alt={`캡처 ${i + 1}`}
                    className="h-full w-full object-cover object-top"
                  />
                </a>
              ) : (
                <div className="flex aspect-[3/5] items-center justify-center rounded-lg border border-dashed border-black/15 p-2 text-center text-xs opacity-60 dark:border-white/20">
                  불러오지 못했어요
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={CAPTURE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload(file);
        }}
      />
      <button
        type="button"
        disabled={full || pending}
        onClick={() => inputRef.current?.click()}
        className={`${secondaryButtonClass} disabled:opacity-40`}
      >
        {pending ? "올리는 중…" : "캡처 추가"}
      </button>
      {full && !error && (
        <p className="text-sm opacity-70">캡처는 방마다 {CAPTURE_LIMIT}장까지 올릴 수 있어요</p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
