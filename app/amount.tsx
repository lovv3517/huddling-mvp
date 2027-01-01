// 금액은 숫자만 크게, 단위는 본문 크기로 보여요. 예) "1억 2,500만 원" (docs/design.md)
export function Amount({ text, className = "text-[28px]" }: { text: string; className?: string }) {
  return (
    <>
      {text.split(/([\d,]+)/).map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className={`mx-0.5 leading-[1.3] font-bold ${className}`}>
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}
