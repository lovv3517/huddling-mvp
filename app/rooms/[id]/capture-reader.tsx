"use client";

// 캡처를 올린 직후, AI가 캡처를 읽어 칸을 채우는 동안과 그 결과를 보여 줘요. (S5)
// 상태: 읽는 중 / 읽음('확인 필요' 표시) / 읽지 못함("직접 적어 주세요") / 오늘 한도 넘음("오늘은 직접 입력해 주세요")
// 주소에 ?read=캡처 id 가 있을 때만 읽어요. 다 읽으면 주소에서 지워서, 새로 고침해도 다시 읽지 않아요.
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { readCaptureFields, type CaptureReadState } from "../actions";

// 같은 캡처를 두 번 읽지 않게 기억해요(개발 모드에서 화면이 두 번 그려져도요).
const started = new Set<string>();

export function CaptureReader({ roomId }: { roomId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const captureId = searchParams.get("read");
  const [result, setResult] = useState<CaptureReadState | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!captureId || started.has(captureId)) return;
    started.add(captureId);
    readCaptureFields(roomId, captureId)
      .catch((): CaptureReadState => ({ status: "failed" }))
      .then((next) => {
        if (!mounted.current) return;
        setResult(next);
        // 주소에서 ?read= 를 지워요. 새로 고침해도 다시 읽지 않게요.
        window.history.replaceState(null, "", pathname);
        if (next.status === "filled") router.refresh(); // 채운 값을 화면에 다시 불러와요
      });
  }, [captureId, roomId, pathname, router]);

  // 주소에 ?read= 가 남아 있으면 아직 읽는 중이에요.
  if (captureId) {
    return (
      <p role="status" className="flex items-center gap-2 rounded-lg bg-black/5 px-4 py-3 text-sm dark:bg-white/10">
        <span aria-hidden className="size-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" />
        캡처를 읽는 중이에요. 그동안 직접 적어도 돼요.
      </p>
    );
  }

  const view = result;
  if (!view) return null;

  const message = {
    filled: "캡처에서 읽은 값을 채웠어요. '확인 필요'가 붙은 칸은 캡처와 맞는지 확인해 주세요.",
    nothing_new: "캡처를 읽었지만 이미 적어 둔 칸은 그대로 뒀어요.",
    unreadable: "캡처에서 숫자를 읽지 못했어요. 직접 적어 주세요.",
    limit: "오늘 읽을 수 있는 캡처를 다 썼어요. 오늘은 직접 입력해 주세요.",
    failed: "캡처를 읽지 못했어요. 직접 적어 주세요.",
  }[view.status];

  const tone =
    view.status === "filled"
      ? "bg-amber-100 text-amber-950 dark:bg-amber-400/15 dark:text-amber-100"
      : "bg-black/5 dark:bg-white/10";

  return (
    <div role="status" className={`flex items-start justify-between gap-3 rounded-lg px-4 py-3 text-sm leading-6 ${tone}`}>
      <p>{message}</p>
      <button
        type="button"
        onClick={() => setResult(null)}
        aria-label="안내 닫기"
        className="-mr-1 shrink-0 px-1 opacity-60 hover:opacity-100"
      >
        ✕
      </button>
    </div>
  );
}
