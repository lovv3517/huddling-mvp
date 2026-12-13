// 행동 기록 (S13): 핵심 지표를 세려고 행동마다 events 표에 한 줄을 남겨요. (decisions 18번)
// 누가(user_id, DB가 로그인한 사람으로 채워요)·무엇을(action)·언제(created_at)만 적어요.
// 방 내용(금액, 메모, 주소, 방 이름)은 넣지 않아요.
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type EventAction = "room_created" | "compare_opened" | "field_note_written" | "room_updated";

// 기록에 실패해도 원래 기능(방 넣기, 저장 등)은 그대로 되어야 해서, 에러를 밖으로 던지지 않아요.
// 실패하면 서버 로그에만 남겨요.
export async function recordEvent(supabase: Supabase, action: EventAction): Promise<void> {
  try {
    const { error } = await supabase.from("events").insert({ action });
    if (error) console.error("[events] 기록하지 못했어요", { action, message: error.message });
  } catch (e) {
    console.error("[events] 기록하지 못했어요", { action, e });
  }
}
