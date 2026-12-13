-- S7. 출퇴근 시간 적기 (decisions 14번)
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.

-- rooms 에 칸 2개를 더해요. 교통수단은 대중교통 하나로 정해서 따로 칸을 두지 않아요.
alter table public.rooms
  -- 회사까지 대중교통으로 걸리는 시간 (분). 사용자가 지도 앱에서 보고 직접 적어요.
  add column commute_minutes integer check (commute_minutes between 0 and 1440),
  -- 환승 횟수
  add column commute_transfers integer check (commute_transfers between 0 and 20);

-- 권한(RLS)은 그대로예요. rooms 에 이미 걸린 "본인 방만 보기 / 고치기" 규칙이
-- 새 칸에도 똑같이 적용돼요.
