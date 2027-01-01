"use client";

// 계정 삭제 (S14)
// 상태: 버튼만 / 확인 창(되돌릴 수 없다는 안내 + 이메일 적기) / 지우는 중 / 오류
// 다 지우면 서버가 / 로 보내요.
import { useActionState, useState } from "react";
import { deleteAccount, type DeleteAccountState } from "./actions";
import { inputClass, secondaryButtonClass } from "../rooms/room-form";

const initialState: DeleteAccountState = { status: "idle" };

export function DeleteAccountSection({ email }: { email: string }) {
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState("");
  const [state, formAction, pending] = useActionState(
    async (prev: DeleteAccountState, formData: FormData): Promise<DeleteAccountState> => {
      try {
        return await deleteAccount(prev, formData);
      } catch (error) {
        // 다 지우고 / 로 넘어가는 것도 이 길로 와요. 그대로 넘겨요.
        if (error instanceof Error && "digest" in error) throw error;
        return { status: "error", message: "계정을 지우지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
      }
    },
    initialState,
  );

  const matches = typed.trim().toLowerCase() === email.toLowerCase();

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className={`${secondaryButtonClass} text-error`}
      >
        계정 삭제
      </button>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-desc"
      className="flex flex-col gap-3"
    >
      <p id="delete-account-title" className="font-semibold">
        모든 기록이 지워지고 되돌릴 수 없어요
      </p>
      <div id="delete-account-desc" className="flex flex-col gap-1 text-muted">
        <p>
          <span className="font-semibold break-all text-foreground">{email}</span> 계정을 지워요.
        </p>
        <p>후보 방, 메모, 올린 캡처, 회사 주소, 사용 기록이 모두 사라져요. 지운 뒤에는 다시 살릴 수 없어요.</p>
      </div>
      <form action={formAction} className="flex flex-col gap-3">
        <label className="flex flex-col gap-2">
          <span>지우려면 위 이메일을 그대로 적어 주세요</span>
          <input
            name="confirm_email"
            type="email"
            autoComplete="off"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="이메일"
            disabled={pending}
            className={inputClass}
          />
        </label>
        {state.status === "error" && !pending && (
          <p role="alert" className="font-medium text-error">
            {state.message}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setAsking(false);
              setTyped("");
            }}
            disabled={pending}
            className={`${secondaryButtonClass} flex-1 px-3`}
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!matches || pending}
            className="btn btn-danger flex-1 px-3"
          >
            {pending ? "지우는 중…" : "영원히 지우기"}
          </button>
        </div>
      </form>
    </div>
  );
}
