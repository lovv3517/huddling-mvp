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
        className={`${secondaryButtonClass} h-11 text-sm text-red-700 sm:w-fit dark:text-red-400`}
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
      className="flex flex-col gap-3 rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-400/40 dark:bg-red-400/10"
    >
      <p id="delete-account-title" className="text-base font-semibold">
        모든 기록이 지워지고 되돌릴 수 없어요
      </p>
      <div id="delete-account-desc" className="flex flex-col gap-1 text-sm leading-6 opacity-80">
        <p>
          <span className="font-semibold break-all">{email}</span> 계정을 지워요.
        </p>
        <p>후보 방, 메모, 올린 캡처, 회사 주소, 사용 기록이 모두 사라져요. 지운 뒤에는 다시 살릴 수 없어요.</p>
      </div>
      <form action={formAction} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span>지우려면 위 이메일을 그대로 적어 주세요</span>
          <input
            name="confirm_email"
            type="email"
            autoComplete="off"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="이메일"
            disabled={pending}
            className={`${inputClass} bg-background`}
          />
        </label>
        {state.status === "error" && !pending && (
          <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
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
            className={`${secondaryButtonClass} h-11 flex-1 bg-background text-sm disabled:opacity-40`}
          >
            그만두기
          </button>
          <button
            type="submit"
            disabled={!matches || pending}
            className="flex h-11 flex-1 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-40"
          >
            {pending ? "지우는 중…" : "영원히 지우기"}
          </button>
        </div>
      </form>
    </div>
  );
}
