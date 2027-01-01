"use client";

// 지도에서 길찾기 열기 (S8)
// 네이버 지도·카카오 지도의 길찾기 화면을 새 탭(휴대폰에서는 지도 앱)으로 열어요.
// 주소는 지도에 직접 적어야 해서, 방 주소와 회사 주소를 보여 주고 '복사' 버튼을 둬요.
// 버튼은 주소가 없어도 늘 눌려요. 없는 주소만 "주소를 적어 주세요"로 알려 줘요.
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MAP_LINKS } from "@/lib/directions";
import { smallButtonClass } from "../room-form";

export function DirectionsLinks({
  roomAddress,
  workAddress,
}: {
  roomAddress: string | null;
  workAddress: string | null;
}) {
  return (
    <div className="mt-4 flex flex-col gap-3">
      <p className="font-medium">지도에서 길찾기 열기</p>
      <dl className="flex flex-col gap-3">
        <AddressRow
          label="출발 (방)"
          address={roomAddress}
          missing={<span className="text-muted">방 주소를 적어 주세요. 방 정보의 &apos;수정&apos;에서 적을 수 있어요.</span>}
        />
        <AddressRow
          label="도착 (회사)"
          address={workAddress}
          missing={
            <span className="text-muted">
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
            className={`${smallButtonClass} gap-1.5`}
          >
            {/* 바로 옆에 이름이 있어서 로고는 따로 읽어 주지 않아요. unoptimized: 작게 압축되면 흐려져서 원본을 그대로 써요. */}
            <Image src={map.logo} alt="" width={22} height={22} unoptimized className="shrink-0 rounded-[6px]" />
            {map.name}
          </a>
        ))}
      </div>
      <p className="text-sm text-muted">지도에서 출발지와 도착지를 붙여 넣고 대중교통 시간을 확인해 보세요.</p>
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
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="wrap-anywhere">{value ?? missing}</dd>
        {failed && (
          <p role="alert" className="text-sm text-error">
            복사하지 못했어요. 주소를 길게 눌러 복사해 주세요.
          </p>
        )}
      </div>
      {value && (
        <button
          type="button"
          onClick={copy}
          aria-label={`${label} 주소 복사`}
          className={smallButtonClass}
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
