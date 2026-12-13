-- S10. 현장 느낌 메모하기 (decisions 17번)
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.

alter table public.rooms
  -- 짧은 평가 태그 4개. good(좋음) / ok(보통) / bad(나쁨) 중 하나, 안 눌렀으면 비어 있음(null)
  add column tag_light text check (tag_light in ('good', 'ok', 'bad')), -- 채광
  add column tag_noise text check (tag_noise in ('good', 'ok', 'bad')), -- 소음
  add column tag_water text check (tag_water in ('good', 'ok', 'bad')), -- 수압
  add column tag_mold  text check (tag_mold  in ('good', 'ok', 'bad')), -- 곰팡이
  -- 태그로 못 담은 것을 적는 자유 글 (1,000자까지)
  add column field_memo text check (char_length(field_memo) <= 1000);

-- 권한(RLS)은 그대로예요. rooms 에 이미 걸린 "본인 방만 보기 / 고치기" 규칙이
-- 새 칸에도 똑같이 적용돼요.
