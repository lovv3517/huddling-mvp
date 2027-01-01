"use client";

// 방 지우기 (S12)
// 상태: 버튼만 / 확인 창("정말 지울까요? 되돌릴 수 없어요") / 지우는 중 / 오류
// 다 지우면 서버가 /rooms 로 보내요.
import { useActionState, useState } from "react";
import { deleteRoom, type DeleteRoomState } from "../actions";
import { secondaryButtonClass } from "../room-form";

const initialState: DeleteRoomState = { status: "idle" };

export function DeleteRoomSection({ roomId, roomName }: { roomId: string; roomName: string }) {
  const [asking, setAsking] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (): Promise<DeleteRoomState> => {
      try {
        return await deleteRoom(roomId);
      } catch (error) {
        // 다 지우고 /rooms 로 넘어가는 것도 이 길로 와요. 그대로 넘겨요.
        if (error instanceof Error && "digest" in error) throw error;
        return { status: "error", message: "지우지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
      }
    },
    initialState,
  );

  if (!asking) {
    return (
      <section className="mt-6 flex flex-col">
        <button
          type="button"
          onClick={() => setAsking(true)}
          className={`${secondaryButtonClass} text-error`}
        >
          방 지우기
        </button>
      </section>
    );
  }

  return (
    <section
      role="alertdialog"
      aria-labelledby="delete-room-title"
      aria-describedby="delete-room-desc"
      className="card mt-6 flex flex-col gap-3"
    >
      <p id="delete-room-title" className="text-lg font-semibold">
        정말 지울까요? 되돌릴 수 없어요
      </p>
      <p id="delete-room-desc" className="text-muted">
        &lsquo;{roomName}&rsquo;의 정보와 메모, 올린 캡처가 모두 지워져요.
      </p>
      {state.status === "error" && !pending && (
        <p role="alert" className="font-medium text-error">
          {state.message}
        </p>
      )}
      <form action={formAction} className="flex gap-2">
        <button
          type="button"
          onClick={() => setAsking(false)}
          disabled={pending}
          className={`${secondaryButtonClass} flex-1`}
        >
          취소
        </button>
        <button
          type="submit"
          disabled={pending}
          className="btn btn-danger flex-1"
        >
          {pending ? "지우는 중…" : "지우기"}
        </button>
      </form>
    </section>
  );
}
