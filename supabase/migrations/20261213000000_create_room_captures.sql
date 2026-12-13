-- S4. 캡처 이미지를 넣어 둘 비공개 저장 공간(captures)과 캡처 표(room_captures)를 만들어요.
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.

-- 1) 비공개 저장 공간 `captures`
--    public = false: 주소를 알아도 그냥은 못 열어요. 잠깐만 열리는 주소(서명된 주소)로만 보여 줘요.
--    한 장 10MB까지, 이미지(JPG·PNG·WEBP·GIF)만 받아요. (decisions 12번)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'captures',
  'captures',
  false,
  10485760, -- 10MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 저장 공간 규칙: 파일 위치가 `{내 user_id}/{room_id}/{파일 id}` 일 때만 보고, 올리고, 지울 수 있어요.
create policy "캡처: 내 폴더만 보기" on storage.objects
  for select to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "캡처: 내 폴더에만 올리기" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'captures' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "캡처: 내 폴더만 지우기" on storage.objects
  for delete to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 2) 캡처 표 `room_captures`: 어떤 방에 어떤 캡처 파일이 붙었는지 적어 둬요.
create table public.room_captures (
  id uuid primary key default gen_random_uuid(),
  -- 방이 지워지면 캡처 줄도 함께 지워져요.
  room_id uuid not null references public.rooms (id) on delete cascade,
  -- 비워 두면 로그인한 사람으로 채워져요. 계정이 지워지면 함께 지워져요.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  storage_path text not null unique check (char_length(storage_path) <= 300),
  created_at timestamptz not null default now()
);

create index room_captures_room_id_created_at_idx on public.room_captures (room_id, created_at);

-- 방마다 캡처는 3장까지예요. 서버 확인을 지나쳐도 여기서 한 번 더 막아요. (decisions 12번)
create function public.limit_room_captures()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- 같은 방에 동시에 올려도 4장이 되지 않게 방 줄을 잠가요.
  perform 1 from public.rooms where id = new.room_id for update;
  if (select count(*) from public.room_captures where room_id = new.room_id) >= 3 then
    raise exception 'room_captures_limit' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger room_captures_limit
  before insert on public.room_captures
  for each row execute function public.limit_room_captures();

-- RLS: 줄마다 주인(user_id = 로그인한 사람)만 보고, 만들고, 지울 수 있어요.
alter table public.room_captures enable row level security;

create policy "본인 캡처만 보기" on public.room_captures
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- 만들 때는 내 방이어야 하고, 파일 위치도 내 폴더 안의 그 방 폴더여야 해요.
create policy "본인 방에만 캡처 붙이기" on public.room_captures
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.user_id = (select auth.uid())
    )
    and storage_path like (select auth.uid())::text || '/' || room_id::text || '/%'
  );

create policy "본인 캡처만 지우기" on public.room_captures
  for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.room_captures to authenticated;
