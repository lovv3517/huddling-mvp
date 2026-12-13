-- S5. AI가 캡처에서 숫자를 읽어 채우기 위한 준비예요.
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.

-- 1) rooms 에 칸 2개를 더해요.
alter table public.rooms
  -- 관리비 (만 원). S9 "현장에서 들은 것"에서도 같은 칸을 써요.
  add column maintenance_fee integer check (maintenance_fee >= 0),
  -- AI가 채워서 아직 사용자가 확인하지 않은 칸 이름 목록이에요. ('확인 필요')
  -- 정해진 7개 칸 이름만 들어갈 수 있어요.
  add column unconfirmed_fields text[] not null default '{}'
    check (
      unconfirmed_fields <@ array[
        'contract_type', 'deposit', 'monthly_rent', 'maintenance_fee',
        'area_m2', 'floor', 'address'
      ]::text[]
    );

-- 2) 하루 한도를 세는 표 `capture_reads`
--    AI에게 캡처를 한 장 읽게 할 때마다 한 줄씩 남겨요. 방 내용은 넣지 않아요.
create table public.capture_reads (
  id uuid primary key default gen_random_uuid(),
  -- 비워 두면 로그인한 사람으로 채워져요. 계정이 지워지면 함께 지워져요.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index capture_reads_user_id_created_at_idx on public.capture_reads (user_id, created_at);

-- 한 사람이 오늘(한국 시간) 4장까지만 읽을 수 있어요. 서버 확인을 지나쳐도 여기서 막아요. (decisions 13번)
create function public.limit_capture_reads()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- 오늘 한국 시간 0시
  today_start timestamptz :=
    date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
begin
  -- 같은 사람이 동시에 여러 장을 올려도 5장이 되지 않게 그 사람 몫을 잠가요.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if (
    select count(*) from public.capture_reads
    where user_id = new.user_id and created_at >= today_start
  ) >= 4 then
    raise exception 'capture_reads_limit' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger capture_reads_limit
  before insert on public.capture_reads
  for each row execute function public.limit_capture_reads();

-- 3) 캡처 올리기도 한 사람이 오늘(한국 시간) 4장까지만 할 수 있어요. (decisions 13번, 2026-12-13)
--    서버 확인을 지나쳐도 여기서 한 번 더 막아요.
create function public.limit_daily_captures()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  today_start timestamptz :=
    date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
begin
  -- 동시에 여러 장을 올려도 5장이 되지 않게 그 사람 몫을 잠가요.
  perform pg_advisory_xact_lock(hashtextextended('captures:' || new.user_id::text, 0));
  if (
    select count(*) from public.room_captures
    where user_id = new.user_id and created_at >= today_start
  ) >= 4 then
    raise exception 'captures_daily_limit' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger room_captures_daily_limit
  before insert on public.room_captures
  for each row execute function public.limit_daily_captures();

-- RLS: 본인 줄만 보고 만들 수 있어요. 고치거나 지우는 규칙은 없어서 아무도 고치거나 지울 수 없어요.
alter table public.capture_reads enable row level security;

create policy "본인 읽기 기록만 보기" on public.capture_reads
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "본인 읽기 기록만 만들기" on public.capture_reads
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

grant select, insert on public.capture_reads to authenticated;
