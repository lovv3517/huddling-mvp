// 비교 표(S11)에서 쓰는 계산이에요: 한 달 실제 비용, 내역 글, 방 순서.
// 규칙: decisions 9번(한 달 실제 비용), 16번(방 순서)
import {
  COST_ITEMS,
  COST_ITEM_LABELS,
  formatMoney,
  needsCheck,
  type CostItem,
  type Room,
} from "./rooms";

// 내역 한 조각. 예) { label: "월세", amount: 60, needsCheck: true }
export type CostPart = { label: string; amount: number; needsCheck: boolean };

export type MonthlyCost = {
  parts: CostPart[]; // 더한 것들
  total: number | null; // 아는 것만 더한 값 (만 원). 더한 게 하나도 없으면 null
  missing: string[]; // 빠진 것. 예) ["관리비 모름", "가스비 모름"]
  needsCheck: boolean; // 더한 값 중 '확인 필요'가 하나라도 있으면 true
};

// 빠진 공과금을 한데 묶어 부를 때 쓰는 짧은 이름. 예) "가스·TV 모름"
// (사용자 결정 2026-12-13: "수도비 모름, 인터넷비 모름, …"처럼 길게 늘어놓지 않아요. decisions 9번)
const MISSING_LABELS: Record<CostItem, string> = {
  water: "수도",
  internet: "인터넷",
  electric: "전기",
  gas: "가스",
  tv: "TV",
};

// 월세 방: 월세 + 관리비 + 따로 내는 항목 금액
// 전세 방: 한 달 대출 이자·보험료 + 관리비 + 따로 내는 항목 금액
// 계약 형태가 없는 방: '계약 형태 모름'을 붙여요. (사용자 결정 2026-12-13) 월세를 적어 두었으면 그건 더해요. (가정)
// 빈 칸은 0으로 치지 않고 "OO 모름"으로 모아요.
export function monthlyCost(room: Room): MonthlyCost {
  const parts: CostPart[] = [];
  const missing: string[] = [];

  if (room.contract_type === "jeonse") {
    if (room.jeonse_monthly_interest !== null) {
      parts.push({ label: "이자·보험료", amount: room.jeonse_monthly_interest, needsCheck: false });
    } else {
      missing.push("이자 모름");
    }
  } else if (room.contract_type === "monthly") {
    if (room.monthly_rent !== null) {
      parts.push({ label: "월세", amount: room.monthly_rent, needsCheck: needsCheck(room, "monthly_rent") });
    } else {
      missing.push("월세 모름");
    }
  } else {
    missing.push("계약 형태 모름");
    if (room.monthly_rent !== null) {
      parts.push({ label: "월세", amount: room.monthly_rent, needsCheck: needsCheck(room, "monthly_rent") });
    }
  }

  if (room.maintenance_fee !== null) {
    parts.push({ label: "관리비", amount: room.maintenance_fee, needsCheck: needsCheck(room, "maintenance_fee") });
  } else {
    missing.push("관리비 모름");
  }

  const included = room.included_items ?? [];
  const separate = room.separate_costs ?? {};
  const missingItems: CostItem[] = [];
  for (const item of COST_ITEMS) {
    if (included.includes(item)) continue; // 관리비에 포함이라 따로 내지 않아요
    const amount = separate[item];
    if (amount === undefined || amount === null) missingItems.push(item);
    else if (amount > 0) parts.push({ label: COST_ITEM_LABELS[item], amount, needsCheck: false });
    // 0을 적은 항목은 안 내는 것이라 내역에 넣지 않아요.
  }
  // 공과금 5개를 하나도 안 적었으면(현장에서 아직 안 들음) 한 줄로, 일부만 빠졌으면 "가스·TV 모름"처럼 묶어요.
  if (missingItems.length === COST_ITEMS.length) {
    missing.push("공과금 아직 안 들었어요");
  } else if (missingItems.length > 0) {
    missing.push(`${missingItems.map((item) => MISSING_LABELS[item]).join("·")} 모름`);
  }

  const total = parts.length > 0 ? parts.reduce((sum, p) => sum + p.amount, 0) : null;
  // 계약 형태가 '확인 필요'면 무엇을 더할지부터 흔들려서 합계에도 붙여요.
  const check =
    parts.some((p) => p.needsCheck) || (room.contract_type !== null && needsCheck(room, "contract_type"));

  return { parts, total, missing, needsCheck: check };
}

// "월세 60 + 관리비 7 + 인터넷 3 + 전기 2"
export function costBreakdown(cost: MonthlyCost): string {
  return cost.parts.map((p) => `${p.label} ${p.amount.toLocaleString("ko-KR")}`).join(" + ");
}

export function formatTotal(cost: MonthlyCost): string {
  return cost.total === null ? "모름" : formatMoney(cost.total);
}

// 방 순서: 한 달 실제 비용이 싼 순. "모름"이 있는 방은 뒤로, 그 안에서는 넣은 순서. (decisions 16번)
// rooms는 넣은 순서(created_at 오름차순)로 들어온다고 봐요.
export function sortForCompare(rooms: Room[]): { room: Room; cost: MonthlyCost }[] {
  const rows = rooms.map((room, index) => ({ room, cost: monthlyCost(room), index }));
  const known = rows
    .filter((r) => r.cost.missing.length === 0 && r.cost.total !== null)
    .sort((a, b) => a.cost.total! - b.cost.total! || a.index - b.index);
  const unknown = rows.filter((r) => !(r.cost.missing.length === 0 && r.cost.total !== null));
  return [...known, ...unknown].map(({ room, cost }) => ({ room, cost }));
}
