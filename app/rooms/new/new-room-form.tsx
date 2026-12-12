"use client";

// 상태: 입력 중 / 저장 중 / 오류. 저장되면 서버가 /rooms로 보내요.
import { useActionState } from "react";
import { emptyFormValues } from "@/lib/rooms";
import { createRoom, type RoomFormState } from "../actions";
import { RoomFields, primaryButtonClass } from "../room-form";

const initialState: RoomFormState = { status: "idle" };

export function NewRoomForm() {
  const [state, formAction, pending] = useActionState(createRoom, initialState);
  const values = state.status === "error" ? state.values : emptyFormValues();

  return (
    <form action={formAction} noValidate className="flex flex-col gap-6">
      <RoomFields
        values={values}
        fieldErrors={state.status === "error" ? state.fieldErrors : undefined}
        message={state.status === "error" ? state.message : undefined}
      />
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "저장하는 중…" : "저장하기"}
      </button>
    </form>
  );
}
