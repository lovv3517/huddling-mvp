// 뒤로가기: 글자 없이 꺾쇠만 든 44px 흰색 원 버튼이에요. 누르면 "내 후보 방"으로 가요.
import Link from "next/link";

export function BackLink() {
  return (
    <Link
      href="/rooms"
      aria-label="내 후보 방으로 돌아가기"
      title="내 후보 방"
      className="btn btn-secondary size-11 min-h-11 shrink-0 p-0"
    >
      <svg
        viewBox="0 0 20 20"
        width={24}
        height={24}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M11.75 4.5 6.25 10l5.5 5.5" />
      </svg>
    </Link>
  );
}
