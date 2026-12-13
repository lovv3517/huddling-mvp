// 캡처(방 화면을 찍은 이미지)에 관한 공통 규칙이에요. 화면과 서버에서 같이 써요.

export const CAPTURE_BUCKET = "captures"; // Supabase Storage 비공개 저장 공간 이름
export const CAPTURE_LIMIT = 3; // 방마다 캡처 장수 (decisions 12번)
export const CAPTURE_MAX_BYTES = 10 * 1024 * 1024; // 한 장 10MB까지 (decisions 12번)
export const CAPTURE_DAILY_LIMIT = 4; // 한 사람이 하루(한국 시간)에 올릴 수 있는 캡처 장수 (decisions 13번)
export const CAPTURE_URL_SECONDS = 60 * 60; // 캡처를 보여 주는 주소가 열려 있는 시간 (1시간)

// AI가 읽을 수 있는 형식만 받아요. (S5에서 Claude API에 보낼 이미지예요)
export const CAPTURE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const CAPTURE_ACCEPT = CAPTURE_TYPES.join(",");

export const CAPTURE_MESSAGES = {
  tooBig: "10MB까지 올릴 수 있어요",
  notImage: "JPG, PNG 같은 이미지 파일만 올릴 수 있어요",
  full: `캡처는 방마다 ${CAPTURE_LIMIT}장까지 올릴 수 있어요`,
  failed: "올리지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
  daily: `캡처는 하루 ${CAPTURE_DAILY_LIMIT}장까지 올릴 수 있어요. 오늘은 직접 입력해 주세요.`,
} as const;

// 올리기 전에 화면에서 먼저 확인해요. 저장 공간도 같은 규칙으로 한 번 더 막아요.
export function checkCaptureFile(file: { size: number; type: string }): string | null {
  if (!CAPTURE_TYPES.includes(file.type)) return CAPTURE_MESSAGES.notImage;
  if (file.size > CAPTURE_MAX_BYTES) return CAPTURE_MESSAGES.tooBig;
  return null;
}

// 오늘 한국 시간 0시를 ISO 글자로 돌려줘요. (하루 한도를 셀 때 써요)
export function koreaTodayStartIso(now = new Date()): string {
  const KST_MS = 9 * 60 * 60 * 1000;
  const kst = new Date(now.getTime() + KST_MS);
  const startUtc = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - KST_MS;
  return new Date(startUtc).toISOString();
}

export type Capture = {
  id: string;
  url: string | null; // 잠깐만 열리는 주소. 만들지 못하면 null
};
