-- S3. 후보 방 표(rooms)를 만들어요.
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  -- 방을 넣은 사람이에요. 비워 두면 로그인한 사람으로 채워져요. 계정이 지워지면 방도 함께 지워져요.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  contract_type text check (contract_type in ('monthly', 'jeonse')),
  deposit integer check (deposit >= 0),          -- 보증금 (만 원)
  monthly_rent integer check (monthly_rent >= 0), -- 월세 (만 원)
  area_m2 numeric(7, 2) check (area_m2 > 0),     -- 전용 면적 (㎡)
  floor text check (char_length(floor) <= 30),    -- 예: "3층", "반지하"
  address text check (char_length(address) <= 200),
  source_url text check (char_length(source_url) <= 2000), -- 원본 링크 (글자 그대로 저장만 해요)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index rooms_user_id_created_at_idx on public.rooms (user_id, created_at);

-- 고칠 때마다 updated_at 을 지금 시각으로 바꿔요.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger rooms_set_updated_at
  before update on public.rooms
  for each row execute function public.set_updated_at();

-- RLS: 줄마다 주인(user_id = 로그인한 사람)만 보고, 만들고, 고칠 수 있어요.
alter table public.rooms enable row level security;

create policy "본인 방만 보기" on public.rooms
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "본인 방만 만들기" on public.rooms
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "본인 방만 고치기" on public.rooms
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 지우기는 S12에서 열어요. 로그인 안 한 사람(anon)에게 맞는 규칙이 없어서 아무 방도 볼 수 없어요.
grant select, insert, update on public.rooms to authenticated;
