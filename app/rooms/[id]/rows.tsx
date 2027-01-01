// 방 화면 카드 안의 "이름 - 값" 한 줄이에요. 구분선 없이 줄 높이로만 나눠요.
import type { ReactNode } from "react";

export function Rows({ children }: { children: ReactNode }) {
  return <dl className="-mb-4 flex flex-col">{children}</dl>;
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-h-14 grid-cols-[80px_minmax(0,1fr)] items-center py-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="flex min-w-0 flex-wrap items-center gap-1.5 tabular-nums">{children}</dd>
    </div>
  );
}

// 빈 칸 표시: 눈에는 회색 작대기만 보이고, 화면 읽어 주는 기능은 "아직 안 적었어요"라고 읽어요.
function NotWritten() {
  return (
    <>
      <span aria-hidden>–</span>
      <span className="sr-only">아직 안 적었어요</span>
    </>
  );
}

export function NotYet({ children = <NotWritten /> }: { children?: ReactNode }) {
  return <span className="text-muted">{children}</span>;
}
