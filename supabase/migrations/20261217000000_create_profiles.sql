-- S2. 회사 주소를 적는 표(profiles)를 만들어요. 한 사람에 한 줄이에요. (decisions 5번)
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.
-- S8(지도에서 길찾기 열기)에서 profiles.work_address 를 읽어요.

create table public.profiles (
  -- 이 줄의 주인이에요. 한 사람에 한 줄이라 기본 키예요. 계정이 지워지면 함께 지워져요.
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  work_address text check (char_length(work_address) <= 200), -- 회사(학교) 주소
  updated_at timestamptz not null default now()
);

-- 고칠 때마다 updated_at 을 지금 시각으로 바꿔요. (S3에서 만든 함수를 다시 써요)
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- RLS: 본인 줄만 보고, 만들고, 고칠 수 있어요.
alter table public.profiles enable row level security;

create policy "본인 프로필만 보기" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "본인 프로필만 만들기" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "본인 프로필만 고치기" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 지우기 규칙은 없어요. 계정을 지우면(S14) 함께 지워져요.
grant select, insert, update on public.profiles to authenticated;
