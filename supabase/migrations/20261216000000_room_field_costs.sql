-- S9. 현장에서 관리비와 포함 항목 적기 (decisions 8·9번)
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.
-- 관리비(maintenance_fee)는 S5에서 이미 만든 칸을 그대로 써요.

alter table public.rooms
  -- 관리비에 포함된 항목. water(수도), internet(인터넷), electric(전기), gas(가스), tv(TV) 중에서만 골라요.
  add column included_items text[] not null default '{}'
    check (included_items <@ array['water', 'internet', 'electric', 'gas', 'tv']::text[]),
  -- 관리비에 포함 안 된 항목별 한 달 예상 금액 (만 원). 예: {"electric": 2, "gas": 3}
  add column separate_costs jsonb not null default '{}'::jsonb
    check (jsonb_typeof(separate_costs) = 'object'),
  -- 전세 방의 한 달 대출 이자·보험료 (만 원)
  add column jeonse_monthly_interest integer check (jeonse_monthly_interest >= 0),
  -- 입주 가능일. "2027-02-15" 같은 날짜 또는 "협의"
  add column move_in text
    check (move_in = '협의' or move_in ~ '^\d{4}-\d{2}-\d{2}$');

-- 권한(RLS)은 그대로예요. rooms 에 이미 걸린 "본인 방만 보기 / 고치기" 규칙이
-- 새 칸에도 똑같이 적용돼요.
