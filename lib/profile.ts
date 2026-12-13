// 회사 주소(S2)를 다루는 공통 규칙이에요. 화면과 서버가 함께 써요.

export const WORK_ADDRESS_MAX = 200;

export type Profile = {
  user_id: string;
  work_address: string | null;
  updated_at: string;
};

// 회사 주소 칸을 확인해요. 앞뒤 빈칸은 지워요.
export function validateWorkAddress(
  raw: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const value = raw.trim();
  if (value.length === 0) return { ok: false, error: "회사 주소를 적어 주세요" };
  if (value.length > WORK_ADDRESS_MAX) {
    return { ok: false, error: `${WORK_ADDRESS_MAX}자까지 적을 수 있어요` };
  }
  return { ok: true, value };
}
