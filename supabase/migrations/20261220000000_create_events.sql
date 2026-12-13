-- S13. 행동 기록 표(events)를 만들어요. PRD 5번 핵심 지표를 세는 데 써요. (decisions 18번)
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.
-- 누가(user_id), 무엇을(action), 언제(created_at)만 적어요. 방 내용(금액, 메모, 주소)은 넣지 않아요.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  -- 이 줄의 주인이에요. 로그인한 사람으로 자동으로 채워져요. 계정이 지워지면 함께 지워져요.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- 기록하는 행동 4가지만 받아요.
  action text not null check (
    action in ('room_created', 'compare_opened', 'field_note_written', 'room_updated')
  ),
  created_at timestamptz not null default now()
);

-- 계정을 지울 때(S14), 사람별로 셀 때 빨리 찾으려고 만들어요.
create index events_user_id_created_at_idx on public.events (user_id, created_at);

-- RLS: 로그인한 사람은 자기 줄을 "넣기만" 할 수 있어요.
-- 보기, 고치기, 지우기 규칙은 일부러 만들지 않았어요. 그래서 사용자는 아무 줄도 볼 수 없어요.
-- 지표는 운영자가 Supabase 대시보드(Table Editor, SQL Editor)에서 봐요.
alter table public.events enable row level security;

create policy "본인 기록만 넣기" on public.events
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

grant insert on public.events to authenticated;
