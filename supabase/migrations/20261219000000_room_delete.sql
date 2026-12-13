-- S12. 후보에서 뺀 방 지우기: 본인 방만 지울 수 있게 해요.
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run 을 눌러 한 번만 실행해요.
--
-- 방을 지우면 함께 사라지는 것
--   - 방 줄 안의 메모·관리비·출퇴근 시간 (같은 줄이라 함께 지워져요)
--   - room_captures 줄 (S4에서 on delete cascade 로 설정해 두었어요)
--   - Storage `captures` 의 이미지 파일 (DB가 못 지워서 서버 코드가 먼저 지워요)
-- 지우지 않는 것
--   - capture_reads (AI 읽기 기록): 방 번호가 없고, 하루 AI 읽기 한도를 세는 데 써요. (decisions 13번)

create policy "본인 방만 지우기" on public.rooms
  for delete to authenticated
  using ((select auth.uid()) = user_id);

grant delete on public.rooms to authenticated;
