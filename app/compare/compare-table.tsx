// 비교 표의 모양이에요. 카드 하나 안에 표를 넣고, 선 없이 줄 높이로만 나눠요. (docs/design.md)
// 방 하나가 한 열이에요. 휴대폰에서는 표만 옆으로 밀려요. (decisions 15·16번)
import type { ReactNode } from "react";
import Link from "next/link";
import { Amount } from "@/app/amount";
import { CheckBadge, ContractBadge } from "@/app/badges";
import { BuildingIcon } from "@/app/building-icon";
import { CheckIcon, DashIcon } from "@/app/icons";
import { NotYet } from "@/app/rooms/[id]/rows";
import { formatTotal, sortForCompare, type MonthlyCost } from "@/lib/compare";
import {
  BUILDING_TYPE_LABELS,
  COST_ITEMS,
  COST_ITEM_LABELS,
  FIELD_TAGS,
  FIELD_TAG_LABELS,
  TAG_VALUE_LABELS,
  formatArea,
  formatCommute,
  formatMoney,
  formatMoveIn,
  needsCheck,
  type CostItem,
  type Room,
} from "@/lib/rooms";

const MEMO_PREVIEW = 40; // 현장 메모는 앞 40자만 보여 줘요 (가정)

export function CompareTable({ rooms }: { rooms: Room[] }) {
  const rows = sortForCompare(rooms);
  // 아이콘이 하나라도 있으면 없는 방도 같은 높이를 비워서, 방 이름 줄이 나란히 맞게 해요.
  const hasIcon = rooms.some((room) => room.building_type !== null && room.building_type !== "other");
  const cells = (render: (room: Room, cost: MonthlyCost) => ReactNode) =>
    rows.map(({ room, cost }) => <Cell key={room.id}>{render(room, cost)}</Cell>);

  return (
    <div className="flex flex-col gap-4">
      <p className="px-1 text-muted">
        한 달 실제 비용이 싼 방부터 보여요. 비용에 &apos;모름&apos;이 있는 방은 뒤에 있어요.
        {rows.length > 1 && <span className="sm:hidden"> 옆으로 밀어서 다른 방을 보세요.</span>}
      </p>
      {/* relative: 화면 읽어 주는 기능용 숨은 글자가 표 밖으로 나가 휴대폰 화면을 넓히지 않게 해요. */}
      <div className="card relative w-fit max-w-full overflow-x-auto p-0 py-2">
        <table className="border-separate border-spacing-0">
          <tbody>
            <Row label="방 이름" belowIcon={hasIcon}>
              {cells((room) => (
                <Link
                  href={`/rooms/${room.id}`}
                  className="flex flex-col gap-2 font-semibold underline-offset-4 wrap-anywhere hover:underline"
                >
                  {/* 종류 이름은 아래 '건물 종류' 줄에 글자로 있어요. */}
                  {hasIcon && (
                    <span className="flex h-10">
                      <BuildingIcon type={room.building_type} size={40} />
                    </span>
                  )}
                  {room.name}
                </Link>
              ))}
            </Row>
            <Row label="한 달 비용">{cells((_, cost) => <CostCell cost={cost} />)}</Row>
            <Row label="보증금">{cells((room) => <DepositCell room={room} />)}</Row>
            <Row label="출퇴근">
              {cells((room) => formatCommute(room.commute_minutes, room.commute_transfers) ?? <Empty />)}
            </Row>
            {COST_ITEMS.map((item) => (
              <Row key={item} label={COST_ITEM_LABELS[item]}>
                {cells((room) => <ItemCell room={room} item={item} />)}
              </Row>
            ))}
            <Row label="건물 종류">
              {cells((room) => (room.building_type ? BUILDING_TYPE_LABELS[room.building_type] : <Empty />))}
            </Row>
            <Row label="전용 면적">
              {cells((room) =>
                room.area_m2 !== null ? (
                  <Checked on={needsCheck(room, "area_m2")}>{formatArea(room.area_m2)}</Checked>
                ) : (
                  <Empty />
                ),
              )}
            </Row>
            <Row label="층">
              {cells((room) =>
                room.floor !== null ? <Checked on={needsCheck(room, "floor")}>{room.floor}</Checked> : <Empty />,
              )}
            </Row>
            <Row label="입주 가능일">
              {cells((room) => (room.move_in !== null ? formatMoveIn(room.move_in) : <Empty />))}
            </Row>
            <Row label="현장 메모">{cells((room) => <MemoCell room={room} />)}</Row>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 한 줄. 맨 왼쪽 항목 이름 칸은 옆으로 밀어도 그대로 보여요.
// shadow는 장식이 아니라, 왼쪽 끝의 얇은 틈으로 밀린 글자가 비치지 않게 덮는 바탕이에요.
// belowIcon: 방 이름 줄은 아이콘이 위에 있어서, 항목 이름도 방 이름과 같은 높이로 내려요.
function Row({ label, belowIcon = false, children }: { label: string; belowIcon?: boolean; children: ReactNode }) {
  return (
    <tr>
      <th
        scope="row"
        className="sticky left-0 z-10 h-14 w-28 min-w-28 bg-surface py-4 pr-2 pl-6 text-left shadow-[-4px_0_0_#fbfcfd] align-top font-normal text-muted"
      >
        {belowIcon ? <span className="block pt-12">{label}</span> : label}
      </th>
      {children}
    </tr>
  );
}

function Cell({ children }: { children: ReactNode }) {
  return <td className="w-52 max-w-52 min-w-52 py-4 pr-6 align-top tabular-nums">{children}</td>;
}

function Empty({ text = "모름" }: { text?: string }) {
  return <span className="text-muted">{text}</span>;
}

function Checked({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span>{children}</span>
      {on && <CheckBadge />}
    </span>
  );
}

// 관리비 포함 항목 한 칸: 포함 / 따로 2만 원 / 모름
function ItemCell({ room, item }: { room: Room; item: CostItem }) {
  const amount = room.separate_costs[item];
  if (room.included_items.includes(item)) {
    return (
      <span className="flex items-center gap-1.5">
        <CheckIcon />
        포함
      </span>
    );
  }
  if (amount === undefined) return <Empty />;
  return (
    <span className="flex items-center gap-1.5">
      <DashIcon />
      따로 {formatMoney(amount)}
    </span>
  );
}

// 합계(숫자만 크게) → '확인 필요' → 모름 목록 → 내역
function CostCell({ cost }: { cost: MonthlyCost }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex flex-wrap items-center gap-1.5">
        {cost.total === null ? (
          <Empty />
        ) : (
          <span>
            <Amount text={formatTotal(cost)} className="text-xl" />
          </span>
        )}
        {cost.needsCheck && <CheckBadge />}
      </span>
      {cost.missing.length > 0 && <span className="text-sm font-medium">{cost.missing.join(", ")}</span>}
      {cost.parts.length > 0 && (
        <span className="text-sm text-muted">
          {cost.parts.map((p, i) => (
            <span key={p.label}>
              {i > 0 && " + "}
              <span className={p.needsCheck ? "rounded bg-[#ffd0da] px-1 text-foreground" : ""}>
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
  if (room.deposit === null && room.contract_type === null) return <Empty />;
  return (
    // 계약 형태를 금액 앞에 붙이면 "월세 1,500만 원"처럼 월세 금액으로 읽혀서, 금액 아래 줄에 배지로 둬요.
    <div className="flex flex-col gap-1.5">
      <Checked on={needsCheck(room, "deposit")}>
        {room.deposit !== null ? formatMoney(room.deposit) : <Empty text="보증금 모름" />}
      </Checked>
      {room.contract_type && (
        <Checked on={needsCheck(room, "contract_type")}>
          <ContractBadge type={room.contract_type} />
        </Checked>
      )}
    </div>
  );
}

// 태그 4개(누른 것만) + 메모 앞부분
function MemoCell({ room }: { room: Room }) {
  const tags = FIELD_TAGS.filter((tag) => room[tag] !== null);
  const memo = room.field_memo;
  if (tags.length === 0 && !memo) return <NotYet />;
  return (
    <div className="flex flex-col gap-1">
      {tags.length > 0 && (
        <p>{tags.map((tag) => `${FIELD_TAG_LABELS[tag]} ${TAG_VALUE_LABELS[room[tag]!]}`).join(", ")}</p>
      )}
      {memo && (
        <p className="text-sm text-muted wrap-anywhere">
          {memo.length > MEMO_PREVIEW ? `${memo.slice(0, MEMO_PREVIEW)}…` : memo}
        </p>
      )}
    </div>
  );
}
