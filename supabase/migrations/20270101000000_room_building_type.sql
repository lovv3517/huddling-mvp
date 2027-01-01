-- 방마다 건물 종류 고르기 (decisions 6번)
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.

alter table public.rooms
  -- villa(빌라) / officetel(오피스텔) / apartment(아파트) / house(주택) / other(기타) 중 하나.
  -- 안 골랐으면 비어 있음(null)이라, 이미 넣은 방은 그대로예요.
  add column building_type text
    check (building_type in ('villa', 'officetel', 'apartment', 'house', 'other'));

-- 권한(RLS)은 그대로예요. rooms 에 이미 걸린 "본인 방만 보기 / 고치기" 규칙이
-- 새 칸에도 똑같이 적용돼요.
