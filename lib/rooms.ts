// 후보 방(rooms)에 관한 공통 규칙이에요: 칸 모양, 입력 확인, 화면에 보여 주는 글자.

export const ROOM_LIMIT = 20; // 한 사람당 넣을 수 있는 방 개수 (decisions 10번)

export type ContractType = "monthly" | "jeonse";

export type Room = {
  id: string;
  name: string;
  contract_type: ContractType | null;
  deposit: number | null; // 만 원
  monthly_rent: number | null; // 만 원
  maintenance_fee: number | null; // 관리비, 만 원
  area_m2: number | null; // ㎡
  floor: string | null;
  address: string | null;
  source_url: string | null;
  unconfirmed_fields: string[]; // AI가 채워서 '확인 필요'인 칸 이름 (S5)
  created_at: string;
  updated_at: string;
};

export const ROOM_COLUMNS =
  "id, name, contract_type, deposit, monthly_rent, maintenance_fee, area_m2, floor, address, source_url, unconfirmed_fields, created_at, updated_at";

// 폼에 적은 값 그대로 (오류가 나도 지우지 않고 다시 보여 주려고 글자로 둬요)
export type RoomFormValues = {
  name: string;
  contract_type: string;
  deposit: string;
  monthly_rent: string;
  maintenance_fee: string;
  area_m2: string;
  floor: string;
  address: string;
  source_url: string;
};

export type RoomFieldErrors = Partial<Record<keyof RoomFormValues, string>>;

export type RoomInput = Omit<Room, "id" | "unconfirmed_fields" | "created_at" | "updated_at">;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isRoomId(value: string) {
  return UUID_PATTERN.test(value);
}

export function emptyFormValues(): RoomFormValues {
  return {
    name: "",
    contract_type: "",
    deposit: "",
    monthly_rent: "",
    maintenance_fee: "",
    area_m2: "",
    floor: "",
    address: "",
    source_url: "",
  };
}

export function roomToFormValues(room: Room): RoomFormValues {
  return {
    name: room.name,
    contract_type: room.contract_type ?? "",
    deposit: room.deposit?.toString() ?? "",
    monthly_rent: room.monthly_rent?.toString() ?? "",
    maintenance_fee: room.maintenance_fee?.toString() ?? "",
    area_m2: room.area_m2?.toString() ?? "",
    floor: room.floor ?? "",
    address: room.address ?? "",
    source_url: room.source_url ?? "",
  };
}

export function readFormValues(formData: FormData): RoomFormValues {
  const get = (key: keyof RoomFormValues) => String(formData.get(key) ?? "");
  return {
    name: get("name"),
    contract_type: get("contract_type"),
    deposit: get("deposit"),
    monthly_rent: get("monthly_rent"),
    maintenance_fee: get("maintenance_fee"),
    area_m2: get("area_m2"),
    floor: get("floor"),
    address: get("address"),
    source_url: get("source_url"),
  };
}

// "1,000" 처럼 쉼표를 넣어도 괜찮아요. 비어 있으면 null.
function parseNumber(raw: string): number | null | "invalid" {
  const text = raw.replace(/[,\s]/g, "");
  if (text === "") return null;
  if (!/^\d+(\.\d+)?$/.test(text)) return "invalid";
  return Number(text);
}

function optionalText(raw: string, max: number): string | null | "too_long" {
  const text = raw.trim();
  if (text === "") return null;
  return text.length > max ? "too_long" : text;
}

// 서버에서 저장하기 전에 꼭 거치는 확인이에요.
export function validateRoom(
  values: RoomFormValues,
): { ok: true; input: RoomInput } | { ok: false; errors: RoomFieldErrors } {
  const errors: RoomFieldErrors = {};

  const name = values.name.trim();
  if (name === "") errors.name = "방 이름을 적어 주세요";
  else if (name.length > 100) errors.name = "방 이름은 100자까지 적을 수 있어요";

  let contract_type: ContractType | null = null;
  if (values.contract_type === "monthly" || values.contract_type === "jeonse") {
    contract_type = values.contract_type;
  } else if (values.contract_type !== "") {
    errors.contract_type = "월세나 전세 중에서 골라 주세요";
  }

  const money = (key: "deposit" | "monthly_rent" | "maintenance_fee") => {
    const n = parseNumber(values[key]);
    if (n === "invalid" || (n !== null && !Number.isInteger(n))) {
      errors[key] = "만 원 단위 숫자로 적어 주세요. 예) 60";
      return null;
    }
    if (n !== null && n > 2_000_000_000) {
      errors[key] = "숫자가 너무 커요";
      return null;
    }
    return n;
  };
  const deposit = money("deposit");
  const monthly_rent = money("monthly_rent");
  const maintenance_fee = money("maintenance_fee");

  let area_m2: number | null = null;
  const area = parseNumber(values.area_m2);
  if (area === "invalid") errors.area_m2 = "㎡ 숫자로 적어 주세요. 예) 23";
  else if (area !== null && (area <= 0 || area >= 100000))
    errors.area_m2 = "면적을 다시 확인해 주세요";
  else area_m2 = area === null ? null : Math.round(area * 100) / 100;

  const text = (key: "floor" | "address" | "source_url", max: number) => {
    const t = optionalText(values[key], max);
    if (t === "too_long") {
      errors[key] = `${max}자까지 적을 수 있어요`;
      return null;
    }
    return t;
  };
  const floor = text("floor", 30);
  const address = text("address", 200);
  // 원본 링크는 글자 그대로 저장만 해요. 그 주소에 접속하지 않아요. (PRD 지킬 것 1번)
  const source_url = text("source_url", 2000);

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    input: {
      name,
      contract_type,
      deposit,
      monthly_rent,
      maintenance_fee,
      area_m2,
      floor,
      address,
      source_url,
    },
  };
}

// ---------- 화면에 보여 주는 글자 ----------

// 60 → "60만 원", 15000 → "1억 5,000만 원"
export function formatMoney(manwon: number): string {
  if (manwon >= 10000) {
    const eok = Math.floor(manwon / 10000);
    const rest = manwon % 10000;
    return rest === 0
      ? `${eok}억 원`
      : `${eok}억 ${rest.toLocaleString("ko-KR")}만 원`;
  }
  return `${manwon.toLocaleString("ko-KR")}만 원`;
}

const M2_PER_PYEONG = 3.3058;

// 23 → "23㎡ · 약 7평"
export function formatArea(m2: number): string {
  const pyeong = Math.round(m2 / M2_PER_PYEONG);
  return `${Number(m2).toLocaleString("ko-KR")}㎡ · 약 ${pyeong}평`;
}

export function contractLabel(type: ContractType | null): string | null {
  if (type === "monthly") return "월세";
  if (type === "jeonse") return "전세";
  return null;
}

// 목록 한 줄의 오른쪽 금액. 전세면 보증금, 아니면 월세를 보여 줘요.
export function listPrice(room: Room): string {
  if (room.contract_type === "jeonse") {
    return room.deposit !== null ? `전세 ${formatMoney(room.deposit)}` : "전세";
  }
  if (room.monthly_rent !== null) return `월세 ${formatMoney(room.monthly_rent)}`;
  return "월세 미입력";
}

// ---------- '확인 필요' (S5) ----------
// AI가 캡처에서 읽어 채우는 칸 7개예요. (decisions 11번)
export const AI_FIELDS = [
  "contract_type",
  "deposit",
  "monthly_rent",
  "maintenance_fee",
  "area_m2",
  "floor",
  "address",
] as const;

export type AiField = (typeof AI_FIELDS)[number];

export function needsCheck(room: Room, field: AiField): boolean {
  return room.unconfirmed_fields.includes(field);
}

export function isAiField(value: string): value is AiField {
  return (AI_FIELDS as readonly string[]).includes(value);
}

// ---------- '확인 필요' 지우기 (S6) ----------
// 고치기로 저장할 때, 값이 바뀐 칸은 사용자가 직접 확인한 것으로 보고 '확인 필요'에서 빼요.
// 값을 그대로 둔 칸은 '확인 필요'로 남아요.
function sameValue(before: unknown, after: unknown): boolean {
  if (before === null || before === undefined) return after === null || after === undefined;
  if (after === null || after === undefined) return false;
  // 면적처럼 숫자 칸은 23 과 23.0 을 같은 값으로 봐요.
  if (typeof after === "number") return Number(before) === after;
  return before === after;
}

export function remainingUnconfirmed(
  before: Record<string, unknown> & { unconfirmed_fields: string[] },
  after: RoomInput,
): string[] {
  return before.unconfirmed_fields.filter(
    (field) => isAiField(field) && sameValue(before[field], after[field]),
  );
}
