// 관리자 키로 Supabase를 쓰는 함수예요. (S14 계정 삭제에서만 써요)
// 이 키는 모든 규칙(RLS)을 건너뛰는 "만능 열쇠"라서 서버에서만 써요.
// - 'server-only' 덕분에 브라우저로 가는 코드에서 이 파일을 부르면 빌드가 멈춰요.
// - 이름에 NEXT_PUBLIC_ 을 붙이지 않아서 브라우저로 보내지지 않아요.
// - 키 값은 .env.local 과 Vercel 환경 변수에만 있어요. 코드와 GitHub에는 없어요.
import "server-only";
import { createClient } from "@supabase/supabase-js";

// 관리자 키가 들어 있는지 먼저 확인할 때 써요. 키 값 자체는 밖으로 내보내지 않아요.
export function hasAdminKey() {
  return Boolean(process.env.SUPABASE_SECRET_KEY);
}

export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY 가 없어요");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    // 관리자 키로 로그인 상태를 저장하거나 새로 고칠 일은 없어요.
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
