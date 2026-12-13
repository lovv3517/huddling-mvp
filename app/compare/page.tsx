// 한 표에서 비교하기 (S11)
// 상태: 방 0개("먼저 후보 방을 넣어 주세요") / 방 1개 이상(표) / '확인 필요' 값은 노란 표시
// 방 하나가 한 열이에요. 휴대폰에서는 옆으로 밀어 넘기고, 넓은 화면에서는 나란히 보여요. (decisions 15·16번)
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  COST_ITEMS,
  COST_ITEM_LABELS,
  FIELD_TAGS,
  FIELD_TAG_LABELS,
  ROOM_COLUMNS,
  TAG_VALUE_LABELS,
  contractLabel,
  formatArea,
  formatCommute,
  formatMoney,
  formatMoveIn,
  needsCheck,
  type Room,
} from "@/lib/rooms";
import { formatTotal, sortForCompare, type MonthlyCost } from "@/lib/compare";
import { recordEvent } from "@/lib/events";

const MEMO_PREVIEW = 40; // 현장 메모는 앞 40자만 보여 줘요 (가정)

export default function ComparePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-5 py-6">
      <Link href="/rooms" className="w-fit text-sm opacity-70 hover:opacity-100">
        ‹ 내 후보 방
      </Link>
      <h1 className="text-2xl font-bold">한 표에서 비교하기</h1>
      <Suspense fallback={<p className="text-sm opacity-60">불러오는 중…</p>}>
        <CompareTable />
      </Suspense>
    </main>
  );
}

async function CompareTable() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  // proxy.ts가 먼저 막아 주지만, 한 번 더 확인해요.
  if (!auth?.claims) redirect("/login");

  // RLS 때문에 내 방만 읽혀요. 넣은 순서로 읽고, 순서는 아래에서 비용 순으로 다시 정해요.
  // 동시에 "비교 표를 열었어요" 기록(S13)을 한 줄 남겨요. 실패해도 표는 그대로 보여요.
  const [{ data, error }] = await Promise.all([
    supabase.from("rooms").select(ROOM_COLUMNS).order("created_at", { ascending: true }),
    recordEvent(supabase, "compare_opened"),
  ]);

  if (error) {
    return <p role="alert" className="text-sm text-red-600">비교 표를 불러오지 못했어요. 새로 고침해 주세요.</p>;
  }

  const rooms = (data ?? []) as Room[];
  if (rooms.length === 0) {
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-dashed border-black/15 p-8 text-center dark:border-white/20">
        <p className="text-sm opacity-70">먼저 후보 방을 넣어 주세요</p>
        <Link
          href="/rooms/new"
          className="mx-auto flex h-11 items-center rounded-lg bg-foreground px-5 text-sm font-semibold text-background"
        >
          후보 방 넣기
        </Link>
      </div>
    );
  }

  const rows = sortForCompare(rooms);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm opacity-70">
        한 달 실제 비용이 싼 방부터 보여요. 비용에 &apos;모름&apos;이 있는 방은 뒤에 있어요.
        {rows.length > 1 && <span className="sm:hidden"> 옆으로 밀어서 다른 방을 보세요.</span>}
      </p>
      <div className="overflow-x-auto pb-2">
        <table className="border-separate border-spacing-0 text-sm">
          <tbody>
            <Row label="방 이름">
              {rows.map(({ room }) => (
                <Cell key={room.id}>
                  <Link href={`/rooms/${room.id}`} className="text-base font-semibold underline-offset-2 hover:underline">
                    {room.name}
                  </Link>
                </Cell>
              ))}
            </Row>
            <Row label="한 달 실제 비용">
              {rows.map(({ room, cost }) => (
                <Cell key={room.id}>
                  <CostCell cost={cost} />
                </Cell>
              ))}
            </Row>
            <Row label="보증금">
              {rows.map(({ room }) => (
                <Cell key={room.id}>
                  <DepositCell room={room} />
                </Cell>
              ))}
            </Row>
            <Row label="출퇴근 시간">
              {rows.map(({ room }) => (
                <Cell key={room.id}>
                  {formatCommute(room.commute_minutes, room.commute_transfers) ?? <Empty />}
                </Cell>
              ))}
            </Row>
            <Row label="관리비 포함 항목">
              {rows.map(({ room }) => {
                const included = COST_ITEMS.filter((item) => room.included_items.includes(item));
                return (
                  <Cell key={room.id}>
                    {included.length > 0 ? included.map((item) => COST_ITEM_LABELS[item]).join(", ") : <Empty text="없음" />}
                  </Cell>
                );
              })}
            </Row>
            <Row label="전용 면적">
              {rows.map(({ room }) => (
                <Cell key={room.id}>
                  {room.area_m2 !== null ? (
                    <Checked on={needsCheck(room, "area_m2")}>{formatArea(room.area_m2)}</Checked>
                  ) : (
                    <Empty />
                  )}
                </Cell>
              ))}
            </Row>
            <Row label="층">
              {rows.map(({ room }) => (
                <Cell key={room.id}>
                  {room.floor !== null ? <Checked on={needsCheck(room, "floor")}>{room.floor}</Checked> : <Empty />}
                </Cell>
              ))}
            </Row>
            <Row label="입주 가능일">
              {rows.map(({ room }) => (
                <Cell key={room.id}>{room.move_in !== null ? formatMoveIn(room.move_in) : <Empty />}</Cell>
              ))}
            </Row>
            <Row label="현장 메모" last>
              {rows.map(({ room }) => (
                <Cell key={room.id} last>
                  <MemoCell room={room} />
                </Cell>
              ))}
            </Row>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 한 줄. 맨 왼쪽 항목 이름 칸은 옆으로 밀어도 그대로 보여요.
function Row({ label, children, last = false }: { label: string; children: ReactNode; last?: boolean }) {
  return (
    <tr>
      <th
        scope="row"
        className={`sticky left-0 z-10 w-24 min-w-24 border-r border-r-black/10 bg-background py-3 pr-3 dark:border-r-white/15 text-left align-top text-xs font-medium ${
          last ? "" : "border-b border-black/10 dark:border-white/15"
        }`}
      >
        <span className="opacity-60">{label}</span>
      </th>
      {children}
    </tr>
  );
}

function Cell({ children, last = false }: { children: ReactNode; last?: boolean }) {
  return (
    <td
      className={`w-44 min-w-44 max-w-56 px-3 py-3 align-top ${
        last ? "" : "border-b border-black/10 dark:border-white/15"
      }`}
    >
      {children}
    </td>
  );
}

function Empty({ text = "—" }: { text?: string }) {
  return <span className="opacity-40">{text}</span>;
}

// '확인 필요' 노란 표시 (S6와 같은 모양)
function CheckBadge() {
  return (
    <span className="rounded bg-amber-200 px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-amber-950 dark:bg-amber-400/30 dark:text-amber-100">
      확인 필요
    </span>
  );
}

function Checked({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span>{children}</span>
      {on && <CheckBadge />}
    </span>
  );
}

// 합계(크게) → '확인 필요' → 모름 목록 → 내역
function CostCell({ cost }: { cost: MonthlyCost }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex flex-wrap items-center gap-1.5">
        <span className={`text-lg font-bold tabular-nums ${cost.total === null ? "opacity-40" : ""}`}>
          {formatTotal(cost)}
        </span>
        {cost.needsCheck && <CheckBadge />}
      </span>
      {cost.missing.length > 0 && (
        <span className="text-xs font-medium text-red-700 dark:text-red-300">{cost.missing.join(", ")}</span>
      )}
      {cost.parts.length > 0 && (
        <span className="text-xs leading-5 opacity-70">
          {cost.parts.map((p, i) => (
            <span key={p.label}>
              {i > 0 && " + "}
              <span className={p.needsCheck ? "rounded bg-amber-200 px-1 text-amber-950 dark:bg-amber-400/30 dark:text-amber-100" : ""}>
                {p.label} {p.amount.toLocaleString("ko-KR")}
                {p.needsCheck && " (확인 필요)"}
              </span>
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

function DepositCell({ room }: { room: Room }) {
  const label = contractLabel(room.contract_type);
  const check = needsCheck(room, "deposit") || needsCheck(room, "contract_type");
  if (room.deposit === null && label === null) return <Empty />;
  return (
    <Checked on={check}>
      {/* 계약 형태를 금액 앞에 붙이면 "월세 1,500만 원"처럼 월세 금액으로 읽혀서, 금액 아래 줄에 따로 적어요. */}
      <span className="flex flex-col">
        <span>{room.deposit !== null ? formatMoney(room.deposit) : <Empty text="보증금 모름" />}</span>
        {label && <span className="text-xs opacity-60">{label} 계약</span>}
      </span>
    </Checked>
  );
}

// 태그 4개(누른 것만) + 메모 앞부분
function MemoCell({ room }: { room: Room }) {
  const tags = FIELD_TAGS.filter((tag) => room[tag] !== null);
  const memo = room.field_memo;
  if (tags.length === 0 && !memo) return <Empty />;
  return (
    <div className="flex flex-col gap-1.5">
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1">
          {tags.map((tag) => {
            const value = room[tag]!;
            const tone =
              value === "good"
                ? "border-emerald-300 text-emerald-800 dark:border-emerald-500/50 dark:text-emerald-200"
                : value === "bad"
                  ? "border-red-300 text-red-800 dark:border-red-500/50 dark:text-red-200"
                  : "border-black/15 dark:border-white/20";
            return (
              <li key={tag} className={`rounded border px-1.5 py-0.5 text-xs whitespace-nowrap ${tone}`}>
                {FIELD_TAG_LABELS[tag]} {TAG_VALUE_LABELS[value]}
              </li>
            );
          })}
        </ul>
      )}
      {memo && (
        <p className="text-xs leading-5 opacity-80">
          {memo.length > MEMO_PREVIEW ? `${memo.slice(0, MEMO_PREVIEW)}…` : memo}
        </p>
      )}
    </div>
  );
}
