import "server-only";

// 캡처 이미지에서 방 숫자를 읽는 코드예요. 서버에서만 돌아요(API 키가 브라우저로 가지 않게요).
// ① 이미지 크기 줄이기 → ② Claude(Haiku)에게 7개 칸 읽게 하기 → ③ 만 원·㎡ 단위로 맞추고 이상한 값 버리기
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import sharp from "sharp";
import * as z from "zod/v4";
import type { AiField, ContractType } from "@/lib/rooms";

export const CAPTURE_READ_DAILY_LIMIT = 4; // 한 사람이 하루(한국 시간)에 읽을 수 있는 장수 (decisions 13번)

const MODEL = "claude-haiku-5-5"; // slices.md S5: Haiku 모델
const MAX_EDGE = 1568; // Claude가 읽는 긴 변 최대 크기. 더 크면 줄여서 보내요(비용·속도).
const M2_PER_PYEONG = 3.3058;

// AI에게 받는 답의 모양이에요. 못 읽은 칸은 null이에요.
const ReadSchema = z.object({
  is_room_listing: z.boolean(),
  contract_type: z.enum(["monthly", "jeonse"]).nullable(),
  deposit_manwon: z.number().nullable(),
  monthly_rent_manwon: z.number().nullable(),
  maintenance_fee_manwon: z.number().nullable(),
  area_m2: z.number().nullable(),
  area_pyeong: z.number().nullable(),
  floor: z.string().nullable(),
  address: z.string().nullable(),
});

const INSTRUCTIONS = `이 이미지는 한국 부동산 앱이나 사이트의 방(원룸, 투룸, 오피스텔 등) 매물 화면 캡처일 수 있어요.
이미지에 보이는 글자만 근거로 아래 칸을 채워 주세요. 보이지 않거나 확실하지 않은 칸은 반드시 null로 두세요. 짐작하지 마세요.

- is_room_listing: 방 매물 정보(가격, 면적 등)가 보이면 true, 아니면 false
- contract_type: 월세면 "monthly", 전세면 "jeonse". 반전세·보증부 월세는 "monthly".
- deposit_manwon: 보증금(전세면 전세금)을 만 원 단위 정수로. 예) "1,000" → 1000, "1억 2,000" → 12000, "5억" → 50000
- monthly_rent_manwon: 월세를 만 원 단위 정수로. 예) "월세 60" → 60. 전세면 null.
  "1000/60" 처럼 적혀 있으면 앞이 보증금, 뒤가 월세예요.
- maintenance_fee_manwon: 관리비를 만 원 단위로. 예) "관리비 7만" → 7, "70,000원" → 7. "없음"이면 0. 안 보이면 null.
- area_m2: 전용 면적(㎡). 공급·계약 면적만 있으면 null. 예) "전용 23.14㎡" → 23.14
- area_pyeong: 전용 면적이 평으로만 적혀 있을 때만 그 숫자. ㎡가 있으면 null.
- floor: 해당 층을 짧게. 예) "3/5층" → "3층", "반지하", "옥탑". 건물 전체 층수는 넣지 마세요.
- address: 동네나 주소를 대략적으로. 예) "역삼동", "서울 강남구 역삼동". 중개사무소 주소는 넣지 마세요.`;

export type CaptureValues = Partial<{
  contract_type: ContractType;
  deposit: number;
  monthly_rent: number;
  maintenance_fee: number;
  area_m2: number;
  floor: string;
  address: string;
}>;

export type CaptureReadResult =
  | { ok: true; values: CaptureValues } // values가 비어 있으면 "읽지 못함"
  | { ok: false }; // API 오류 등

export function hasApiKey() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

// 휴대폰 캡처는 크고 길어요. 긴 변을 1568px 이하 JPG로 줄여요. (Claude가 받는 이미지 크기 한도도 지켜요)
async function shrink(image: ArrayBuffer): Promise<string> {
  const jpeg = await sharp(Buffer.from(image), { animated: false })
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 85 })
    .toBuffer();
  return jpeg.toString("base64");
}

// 정수이고 0 이상이며 너무 크지 않은 금액만 받아요.
function money(n: number | null, max: number): number | undefined {
  if (n === null || !Number.isFinite(n) || n < 0 || n > max) return undefined;
  return Math.round(n);
}

function shortText(t: string | null, max: number): string | undefined {
  const text = t?.trim();
  if (!text || text.length > max) return undefined;
  return text;
}

// AI 답을 rooms 칸 모양으로 바꿔요. 이상한 값은 버려요(칸을 비워 둬요).
function toValues(read: z.infer<typeof ReadSchema>): CaptureValues {
  if (!read.is_room_listing) return {};
  const values: CaptureValues = {};
  if (read.contract_type) values.contract_type = read.contract_type;
  values.deposit = money(read.deposit_manwon, 2_000_000_000);
  values.monthly_rent = money(read.monthly_rent_manwon, 100_000);
  values.maintenance_fee = money(read.maintenance_fee_manwon, 10_000);

  let area = read.area_m2;
  if (area === null && read.area_pyeong !== null) area = read.area_pyeong * M2_PER_PYEONG;
  if (area !== null && Number.isFinite(area) && area > 0 && area < 100000) {
    values.area_m2 = Math.round(area * 100) / 100;
  }
  values.floor = shortText(read.floor, 30);
  values.address = shortText(read.address, 200);

  // undefined 칸은 지워요.
  for (const key of Object.keys(values) as AiField[]) {
    if (values[key as keyof CaptureValues] === undefined) delete values[key as keyof CaptureValues];
  }
  return values;
}

export async function readCaptureImage(image: ArrayBuffer): Promise<CaptureReadResult> {
  try {
    const data = await shrink(image);
    // API 키는 환경 변수 ANTHROPIC_API_KEY 에서 자동으로 읽어요. 코드에는 적지 않아요.
    const client = new Anthropic({ timeout: 45_000, maxRetries: 1 });
    const response = await client.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: "low", format: zodOutputFormat(ReadSchema) },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data } },
            { type: "text", text: INSTRUCTIONS },
          ],
        },
      ],
    });

    // 거절되거나 중간에 끊기면 읽지 못한 것으로 쳐요.
    if (response.stop_reason !== "end_turn" || !response.parsed_output) {
      return { ok: true, values: {} };
    }
    return { ok: true, values: toValues(response.parsed_output) };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("[capture-read] ANTHROPIC_API_KEY가 맞지 않아요");
    } else if (error instanceof Anthropic.RateLimitError) {
      console.error("[capture-read] Claude API 요청이 너무 많아요");
    } else if (error instanceof Anthropic.APIError) {
      console.error(`[capture-read] Claude API 오류 ${error.status}: ${error.message}`);
    } else {
      console.error("[capture-read] 읽기 실패", error);
    }
    return { ok: false };
  }
}
