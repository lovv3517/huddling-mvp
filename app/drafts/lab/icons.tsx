// 있음·없음 표시에 쓰는 20px 선 아이콘이에요. 늘 글자와 함께 써요.
const common = {
  viewBox: "0 0 20 20",
  width: 20,
  height: 20,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function CheckIcon() {
  return (
    <svg {...common}>
      <path d="m4.5 10.5 3.5 3.5 7.5-8" />
    </svg>
  );
}

export function DashIcon() {
  return (
    <svg {...common}>
      <path d="M5.5 10h9" />
    </svg>
  );
}
