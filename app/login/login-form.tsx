"use client";

// 로그인 화면의 입력 칸과 버튼이에요.
// 상태: 입력 전 / 보내는 중 / 메일을 보냈어요 / 오류
import { useActionState } from "react";
import { sendLoginLink, type LoginState } from "./actions";

const initialState: LoginState = { status: "idle" };

export function LoginForm({ linkError }: { linkError: boolean }) {
  const [state, formAction, pending] = useActionState(
    sendLoginLink,
    initialState,
  );

  if (state.status === "sent") {
    return (
      <div className="rounded-xl border border-black/10 p-5 dark:border-white/15">
        <p className="text-lg font-semibold">메일을 보냈어요</p>
        <p className="mt-2 text-sm leading-6 opacity-80">
          <span className="font-medium">{state.email}</span> 메일함에서
          로그인 링크를 눌러 주세요. 메일이 안 보이면 스팸함도 확인해 주세요.
        </p>
      </div>
    );
  }

  const message =
    state.status === "error"
      ? state.message
      : linkError
        ? "로그인 링크가 만료됐거나 이미 쓰였어요. 메일을 다시 받아 주세요."
        : null;

  return (
    <form action={formAction} className="flex flex-col gap-3" noValidate>
      <label htmlFor="email" className="text-sm font-medium">
        이메일
      </label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        placeholder="name@example.com"
        defaultValue={state.status === "error" ? state.email : ""}
        aria-invalid={message ? true : undefined}
        aria-describedby={message ? "login-error" : undefined}
        className="h-12 rounded-lg border border-black/15 bg-transparent px-3 text-base outline-none focus:border-black dark:border-white/20 dark:focus:border-white"
      />
      {message && (
        <p id="login-error" role="alert" className="text-sm text-red-600">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-lg bg-foreground text-base font-semibold text-background disabled:opacity-50"
      >
        {pending ? "보내는 중…" : "로그인 링크 받기"}
      </button>
    </form>
  );
}
