"use client";

// 지도에서 길찾기 열기 (S8)
// 네이버 지도·카카오 지도의 길찾기 화면을 새 탭(휴대폰에서는 지도 앱)으로 열어요.
// 주소는 지도에 직접 적어야 해서, 방 주소와 회사 주소를 보여 주고 '복사' 버튼을 둬요.
// 버튼은 주소가 없어도 늘 눌려요. 없는 주소만 "주소를 적어 주세요"로 알려 줘요.
import { useState } from "react";
import Link from "next/link";
import { MAP_LINKS } from "@/lib/directions";
import { secondaryButtonClass } from "../room-form";

export function DirectionsLinks({
  roomAddress,
  workAddress,
}: {
  roomAddress: string | null;
  workAddress: string | null;
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-black/10 pt-3 dark:border-white/15">
      <p className="text-sm font-medium">지도에서 길찾기 열기</p>
      <dl className="flex flex-col gap-2 text-sm">
        <AddressRow
          label="출발 (방)"
          address={roomAddress}
          missing={<span className="opacity-70">방 주소를 적어 주세요. 위 &apos;고치기&apos;에서 적을 수 있어요.</span>}
        />
        <AddressRow
          label="도착 (회사)"
          address={workAddress}
          missing={
            <span className="opacity-70">
              회사 주소를 적어 주세요.{" "}
              <Link href="/settings" className="underline underline-offset-4">
                회사 주소 적기
              </Link>
            </span>
          }
        />
      </dl>
      <div className="grid grid-cols-2 gap-2">
        {MAP_LINKS.map((map) => (
          <a
            key={map.name}
            href={map.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${secondaryButtonClass} h-11 px-3 text-sm`}
          >
            {map.name}
          </a>
        ))}
      </div>
      <p className="text-xs opacity-60">지도에서 출발지와 도착지를 붙여 넣고 대중교통 시간을 확인해 보세요.</p>
    </div>
  );
}

function AddressRow({
  label,
  address,
  missing,
}: {
  label: string;
  address: string | null;
  missing: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const value = address?.trim() || null;

  async function copy() {
    if (!value) return;
    const ok = await copyText(value);
    setFailed(!ok);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <dt className="text-xs opacity-60">{label}</dt>
        <dd className="break-words">{value ?? missing}</dd>
        {failed && (
          <p role="alert" className="text-xs text-red-600">
            복사하지 못했어요. 주소를 길게 눌러 복사해 주세요.
          </p>
        )}
      </div>
      {value && (
        <button
          type="button"
          onClick={copy}
          aria-label={`${label} 주소 복사`}
          className={`${secondaryButtonClass} h-9 shrink-0 px-3 text-sm`}
        >
          <span aria-live="polite">{copied ? "복사했어요" : "복사"}</span>
        </button>
      )}
    </div>
  );
}

// 글자를 복사해요. 기본 복사 기능이 막힌 브라우저(일부 휴대폰, 앱 안 브라우저)에서는 옛날 방식으로 한 번 더 해 봐요.
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    box.remove();
    return ok;
  }
}
