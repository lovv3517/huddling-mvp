// 20px 아이콘. 있음·없음 표시에서는 글자와 함께 써요. 방 정보의 칸마다 있는 "맞아요" 버튼만 체크 아이콘 하나로 써요.
export function CheckIcon() {
  return <Icon d="m4.5 10.5 3.5 3.5 7.5-8" />;
}

export function DashIcon() {
  return <Icon d="M5.5 10h9" />;
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0"
    >
      <path d={d} />
    </svg>
  );
}
