// 후보 방(rooms)에 관한 공통 규칙이에요: 칸 모양, 입력 확인, 화면에 보여 주는 글자.

export const ROOM_LIMIT = 20; // 한 사람당 넣을 수 있는 방 개수 (decisions 10번)

export type ContractType = "monthly" | "jeonse";

// 건물 종류. 고르는 버튼과 아이콘은 이 순서와 이름을 써요. 안 골라도 저장돼요.
export const BUILDING_TYPES = ["villa", "officetel", "apartment", "house", "other"] as const;
export type BuildingType = (typeof BUILDING_TYPES)[number];

export const BUILDING_TYPE_LABELS: Record<BuildingType, string> = {
  villa: "빌라",
  officetel: "오피스텔",
  apartment: "아파트",
  house: "주택",
  other: "기타",
};

export function isBuildingType(value: string): value is BuildingType {
  return (BUILDING_TYPES as readonly string[]).includes(value);
}

export type Room = {
  id: string;
  name: string;
  building_type: BuildingType | null;
  contract_type: ContractType | null;
  deposit: number | null; // 만 원
  monthly_rent: number | null; // 만 원
  maintenance_fee: number | null; // 관리비, 만 원
  area_m2: number | null; // ㎡
  floor: string | null;
  address: string | null;
  source_url: string | null;
  unconfirmed_fields: string[]; // AI가 채워서 '확인 필요'인 칸 이름 (S5)
  commute_minutes: number | null; // 회사까지 대중교통 시간, 분 (S7)
  commute_transfers: number | null; // 환승 횟수 (S7)
  included_items: CostItem[]; // 관리비에 포함된 항목 (S9)
  separate_costs: Partial<Record<CostItem, number>>; // 따로 내는 항목별 한 달 금액, 만 원 (S9)
  jeonse_monthly_interest: number | null; // 전세 한 달 대출 이자·보험료, 만 원 (S9)
  move_in: string | null; // 입주 가능일 "2027-02-15" 또는 "협의" (S9)
  tag_light: TagValue | null; // 채광 (S10)
  tag_noise: TagValue | null; // 소음 (S10)
  tag_water: TagValue | null; // 수압 (S10)
  tag_mold: TagValue | null; // 곰팡이 (S10)
  field_memo: string | null; // 현장 메모 자유 글 (S10)
  created_at: string;
  updated_at: string;
};

export const ROOM_COLUMNS =
  "id, name, building_type, contract_type, deposit, monthly_rent, maintenance_fee, area_m2, floor, address, source_url, unconfirmed_fields, commute_minutes, commute_transfers, included_items, separate_costs, jeonse_monthly_interest, move_in, tag_light, tag_noise, tag_water, tag_mold, field_memo, created_at, updated_at";

// 폼에 적은 값 그대로 (오류가 나도 지우지 않고 다시 보여 주려고 글자로 둬요)
export type RoomFormValues = {
  name: string;
  building_type: string;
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

// 출퇴근 칸(S7), 현장 비용 칸(S9), 현장 메모 칸(S10)은 따로 저장해요. 방 정보 고치기 폼에는 들어가지 않아요.
// (관리비는 두 곳 모두에서 고칠 수 있어요.)
export type RoomInput = Omit<
  Room,
  | "id"
  | "unconfirmed_fields"
  | "commute_minutes"
  | "commute_transfers"
  | "included_items"
  | "separate_costs"
  | "jeonse_monthly_interest"
  | "move_in"
  | FieldTag
  | "field_memo"
  | "created_at"
  | "updated_at"
>;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isRoomId(value: string) {
  return UUID_PATTERN.test(value);
}

export function emptyFormValues(): RoomFormValues {
  return {
    name: "",
    building_type: "",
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
    building_type: room.building_type ?? "",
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
    building_type: get("building_type"),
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

  let building_type: BuildingType | null = null;
  if (isBuildingType(values.building_type)) building_type = values.building_type;
  else if (values.building_type !== "") errors.building_type = "건물 종류를 다시 골라 주세요";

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
      building_type,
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

// 23 → "23㎡ (약 7평)"
export function formatArea(m2: number): string {
  const pyeong = Math.round(m2 / M2_PER_PYEONG);
  return `${Number(m2).toLocaleString("ko-KR")}㎡ (약 ${pyeong}평)`;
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

// ---------- 출퇴근 시간 (S7) ----------
// 교통수단은 대중교통 하나로 정해요. 시간은 사용자가 지도 앱에서 보고 직접 적어요. (decisions 14번)
export type CommuteFormValues = { commute_minutes: string; commute_transfers: string };
export type CommuteFieldErrors = Partial<Record<keyof CommuteFormValues, string>>;
export type CommuteInput = { commute_minutes: number | null; commute_transfers: number | null };

export const COMMUTE_MAX_MINUTES = 1440;
export const COMMUTE_MAX_TRANSFERS = 20;

export function commuteToFormValues(room: Room): CommuteFormValues {
  return {
    commute_minutes: room.commute_minutes?.toString() ?? "",
    commute_transfers: room.commute_transfers?.toString() ?? "",
  };
}

export function readCommuteValues(formData: FormData): CommuteFormValues {
  return {
    commute_minutes: String(formData.get("commute_minutes") ?? ""),
    commute_transfers: String(formData.get("commute_transfers") ?? ""),
  };
}

// 0 이상 정수인지 확인해요. 둘 다 비우면 출퇴근 기록을 지워요.
export function validateCommute(
  values: CommuteFormValues,
): { ok: true; input: CommuteInput } | { ok: false; errors: CommuteFieldErrors } {
  const errors: CommuteFieldErrors = {};
  const whole = (key: keyof CommuteFormValues, max: number, example: string) => {
    const text = values[key].replace(/[,\s]/g, "");
    if (text === "") return null;
    if (!/^\d+$/.test(text)) {
      errors[key] = `0 이상 숫자로 적어 주세요. 예) ${example}`;
      return null;
    }
    const n = Number(text);
    if (n > max) {
      errors[key] = `${max}까지 적을 수 있어요`;
      return null;
    }
    return n;
  };
  const commute_minutes = whole("commute_minutes", COMMUTE_MAX_MINUTES, "35");
  const commute_transfers = whole("commute_transfers", COMMUTE_MAX_TRANSFERS, "1");
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, input: { commute_minutes, commute_transfers } };
}

// 35, 1 → "대중교통 35분 · 환승 1번" / 비어 있으면 null
export function formatCommute(minutes: number | null, transfers: number | null): string | null {
  if (minutes === null && transfers === null) return null;
  const parts = ["대중교통"];
  if (minutes !== null) parts.push(`${minutes}분`);
  const head = parts.join(" ");
  if (transfers === null) return head;
  return `${head} · 환승 ${transfers}번`;
}

// ---------- 현장에서 들은 관리비와 포함 항목 (S9) ----------
// 항목 5개를 체크하면 "관리비에 포함", 안 하면 "따로 냄"이에요. 따로 내는 항목마다 한 달 금액을 적어요. (decisions 8번)
// 전세 방은 한 달 대출 이자·보험료를 적어요. (decisions 9번)
export const COST_ITEMS = ["water", "internet", "electric", "gas", "tv"] as const;
export type CostItem = (typeof COST_ITEMS)[number];

export const COST_ITEM_LABELS: Record<CostItem, string> = {
  water: "수도",
  internet: "인터넷",
  electric: "전기",
  gas: "가스",
  tv: "TV",
};

export const MOVE_IN_NEGOTIABLE = "협의";
const MAX_MANWON = 2_000_000_000;

export type FieldCostsFormValues = {
  maintenance_fee: string;
  included: CostItem[];
  costs: Record<CostItem, string>;
  jeonse_monthly_interest: string;
  move_in_type: "" | "date" | "negotiable";
  move_in_date: string;
};

export type FieldCostsErrorKey = "maintenance_fee" | "jeonse_monthly_interest" | "move_in" | `cost_${CostItem}`;
export type FieldCostsFieldErrors = Partial<Record<FieldCostsErrorKey, string>>;

export type FieldCostsInput = {
  maintenance_fee: number | null;
  included_items: CostItem[];
  separate_costs: Partial<Record<CostItem, number>>;
  jeonse_monthly_interest?: number | null; // 전세 방일 때만 저장해요
  move_in: string | null;
};

export function isCostItem(value: string): value is CostItem {
  return (COST_ITEMS as readonly string[]).includes(value);
}

export function fieldCostsToFormValues(room: Room): FieldCostsFormValues {
  const costs = {} as Record<CostItem, string>;
  for (const item of COST_ITEMS) costs[item] = room.separate_costs?.[item]?.toString() ?? "";
  const moveIn = room.move_in;
  return {
    maintenance_fee: room.maintenance_fee?.toString() ?? "",
    included: [...(room.included_items ?? [])],
    costs,
    jeonse_monthly_interest: room.jeonse_monthly_interest?.toString() ?? "",
    move_in_type: moveIn === null ? "" : moveIn === MOVE_IN_NEGOTIABLE ? "negotiable" : "date",
    move_in_date: moveIn !== null && moveIn !== MOVE_IN_NEGOTIABLE ? moveIn : "",
  };
}

export function readFieldCostsValues(formData: FormData): FieldCostsFormValues {
  const get = (key: string) => String(formData.get(key) ?? "");
  const costs = {} as Record<CostItem, string>;
  for (const item of COST_ITEMS) costs[item] = get(`cost_${item}`);
  const type = get("move_in_type");
  return {
    maintenance_fee: get("maintenance_fee"),
    included: formData.getAll("included").map(String).filter(isCostItem),
    costs,
    jeonse_monthly_interest: get("jeonse_monthly_interest"),
    move_in_type: type === "date" || type === "negotiable" ? type : "",
    move_in_date: get("move_in_date"),
  };
}

function isRealDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

// 서버에서 저장하기 전에 꼭 거치는 확인이에요. 금액은 0 이상 만 원 단위 정수예요.
// 체크한(관리비에 포함된) 항목의 금액은 지워요. 포함이라 따로 내지 않으니까요.
export function validateFieldCosts(
  values: FieldCostsFormValues,
  isJeonse: boolean,
): { ok: true; input: FieldCostsInput } | { ok: false; errors: FieldCostsFieldErrors } {
  const errors: FieldCostsFieldErrors = {};
  const money = (raw: string, key: FieldCostsErrorKey) => {
    const text = raw.replace(/[,\s]/g, "");
    if (text === "") return null;
    if (!/^\d+$/.test(text)) {
      errors[key] = "0 이상 만 원 단위 숫자로 적어 주세요. 예) 7";
      return null;
    }
    const n = Number(text);
    if (n > MAX_MANWON) {
      errors[key] = "숫자가 너무 커요";
      return null;
    }
    return n;
  };

  const maintenance_fee = money(values.maintenance_fee, "maintenance_fee");
  const included_items = COST_ITEMS.filter((item) => values.included.includes(item));
  const separate_costs: Partial<Record<CostItem, number>> = {};
  for (const item of COST_ITEMS) {
    if (included_items.includes(item)) continue;
    const n = money(values.costs[item], `cost_${item}`);
    if (n !== null) separate_costs[item] = n;
  }

  const input: FieldCostsInput = { maintenance_fee, included_items, separate_costs, move_in: null };
  if (isJeonse) input.jeonse_monthly_interest = money(values.jeonse_monthly_interest, "jeonse_monthly_interest");

  if (values.move_in_type === "negotiable") input.move_in = MOVE_IN_NEGOTIABLE;
  else if (values.move_in_type === "date") {
    if (!isRealDate(values.move_in_date)) errors.move_in = "입주 가능일을 골라 주세요";
    else input.move_in = values.move_in_date;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, input };
}

// 아무것도 안 적었으면 true ("비어 있음" 상태)
export function fieldCostsEmpty(room: Room): boolean {
  return (
    room.maintenance_fee === null &&
    (room.included_items ?? []).length === 0 &&
    Object.keys(room.separate_costs ?? {}).length === 0 &&
    room.jeonse_monthly_interest === null &&
    room.move_in === null
  );
}

// "2027-02-15" → "2027년 2월 15일", "협의" → "협의"
export function formatMoveIn(moveIn: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(moveIn);
  if (!m) return moveIn;
  return `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일`;
}

// ---------- 현장 느낌 메모 (S10, decisions 17번) ----------
// 태그 4개(채광·소음·수압·곰팡이)마다 좋음 / 보통 / 나쁨 중 하나, 안 눌러도 돼요. 자유 글 한 칸.

export const FIELD_TAGS = ["tag_light", "tag_noise", "tag_water", "tag_mold"] as const;
export type FieldTag = (typeof FIELD_TAGS)[number];

export const FIELD_TAG_LABELS: Record<FieldTag, string> = {
  tag_light: "채광",
  tag_noise: "소음",
  tag_water: "수압",
  tag_mold: "곰팡이",
};

export const TAG_VALUES = ["good", "ok", "bad"] as const;
export type TagValue = (typeof TAG_VALUES)[number];

export const TAG_VALUE_LABELS: Record<TagValue, string> = {
  good: "좋음",
  ok: "보통",
  bad: "나쁨",
};

export const FIELD_MEMO_MAX = 1000; // (가정) 메모 길이 제한

export type FieldMemoFormValues = Record<FieldTag, string> & { field_memo: string };
export type FieldMemoInput = Record<FieldTag, TagValue | null> & { field_memo: string | null };

export function isTagValue(value: string): value is TagValue {
  return (TAG_VALUES as readonly string[]).includes(value);
}

export function fieldMemoToFormValues(room: Room): FieldMemoFormValues {
  return {
    tag_light: room.tag_light ?? "",
    tag_noise: room.tag_noise ?? "",
    tag_water: room.tag_water ?? "",
    tag_mold: room.tag_mold ?? "",
    field_memo: room.field_memo ?? "",
  };
}

export function readFieldMemoValues(formData: FormData): FieldMemoFormValues {
  const text = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
  };
  return {
    tag_light: text("tag_light"),
    tag_noise: text("tag_noise"),
    tag_water: text("tag_water"),
    tag_mold: text("tag_mold"),
    field_memo: text("field_memo"),
  };
}

export function validateFieldMemo(
  values: FieldMemoFormValues,
): { ok: true; input: FieldMemoInput } | { ok: false; message: string } {
  const tags = {} as Record<FieldTag, TagValue | null>;
  for (const tag of FIELD_TAGS) {
    const v = values[tag].trim();
    if (v === "") tags[tag] = null;
    else if (isTagValue(v)) tags[tag] = v;
    else return { ok: false, message: `${FIELD_TAG_LABELS[tag]}은 좋음, 보통, 나쁨 중에서 골라 주세요` };
  }
  const memo = values.field_memo.trim();
  if (memo.length > FIELD_MEMO_MAX) {
    return { ok: false, message: `메모는 ${FIELD_MEMO_MAX.toLocaleString("ko-KR")}자까지 적을 수 있어요` };
  }
  return { ok: true, input: { ...tags, field_memo: memo === "" ? null : memo } };
}

export function fieldMemoEmpty(room: Room): boolean {
  return FIELD_TAGS.every((tag) => room[tag] === null) && room.field_memo === null;
}
