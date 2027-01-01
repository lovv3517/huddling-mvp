"use client";

// 출퇴근 칸 (S7)
// 상태: 비어 있음("출퇴근 시간을 적어 주세요") / 적음("대중교통 35분 · 환승 1번") / 고치는 중
// 지도 앱에서 본 시간을 직접 적어요. 교통수단은 대중교통 하나예요. (decisions 14번)
import { useActionState, useState } from "react";
import {
  COMMUTE_MAX_MINUTES,
  COMMUTE_MAX_TRANSFERS,
  commuteToFormValues,
  formatCommute,
  type Room,
} from "@/lib/rooms";
import { updateCommute, type CommuteFormState } from "../actions";
import { inputClass, primaryButtonClass, secondaryButtonClass, textButtonClass } from "../room-form";
import { DirectionsLinks } from "./directions-links";
import { useToast } from "@/app/toast";

const initialState: CommuteFormState = { status: "idle" };

// workAddress: 회사 주소(S2). 지도에서 길찾기 열기(S8)에서 보여 줘요.
export function CommuteSection({ room, workAddress }: { room: Room; workAddress: string | null }) {
  const [editing, setEditing] = useState(false);
  const [toast, showToast] = useToast();
  const [state, formAction, pending] = useActionState(
    async (prev: CommuteFormState, formData: FormData) => {
      const next = await updateCommute(room.id, prev, formData);
      if (next.status === "saved") {
        setEditing(false);
        showToast("저장했어요");
      }
      return next;
    },
    initialState,
  );

  const summary = formatCommute(room.commute_minutes, room.commute_transfers);

  return (
    <section aria-labelledby="commute-title" className="card flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="commute-title" className="text-lg font-semibold">
          출퇴근
        </h2>
        {!editing && summary && (
          <button type="button" onClick={() => setEditing(true)} className={textButtonClass}>
            수정
          </button>
        )}
      </div>

      {editing ? (
        renderForm()
      ) : summary ? (
        <p className="tabular-nums">{summary}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-muted">
            출퇴근 시간을 적어 주세요. 지도 앱에서 회사까지 대중교통으로 걸리는 시간을 보고 적으면 돼요.
          </p>
          <button type="button" onClick={() => setEditing(true)} className={secondaryButtonClass}>
            출퇴근 시간 적기
          </button>
        </div>
      )}

      {/* 지도에서 길찾기 열기 (S8): 지도에서 본 시간을 위 칸에 적어요. */}
      <DirectionsLinks roomAddress={room.address} workAddress={workAddress} />
      {toast}
    </section>
  );

  function renderForm() {
    const values = state.status === "error" ? state.values : commuteToFormValues(room);
    const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
    return (
      <form action={formAction} noValidate className="flex flex-col gap-4">
        <p className="text-muted">대중교통 기준이에요. 둘 다 비우고 저장하면 지워져요.</p>
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            id="commute_minutes"
            label="걸리는 시간"
            unit="분"
            placeholder="35"
            max={COMMUTE_MAX_MINUTES}
            defaultValue={values.commute_minutes}
            error={errors.commute_minutes}
          />
          <NumberField
            id="commute_transfers"
            label="환승"
            unit="번"
            placeholder="1"
            max={COMMUTE_MAX_TRANSFERS}
            defaultValue={values.commute_transfers}
            error={errors.commute_transfers}
          />
        </div>
        {state.status === "error" && state.message && (
          <p role="alert" className="text-error">
            {state.message}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setEditing(false)} disabled={pending} className={secondaryButtonClass}>
            취소
          </button>
          <button type="submit" disabled={pending} className={primaryButtonClass}>
            {pending ? "저장하는 중…" : "저장"}
          </button>
        </div>
      </form>
    );
  }
}

function NumberField({
  id,
  label,
  unit,
  placeholder,
  max,
  defaultValue,
  error,
}: {
  id: string;
  label: string;
  unit: string;
  placeholder: string;
  max: number;
  defaultValue: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          defaultValue={defaultValue}
          placeholder={placeholder}
          maxLength={String(max).length + 1}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${inputClass} pr-10 tabular-nums`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted">{unit}</span>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-error">
          {error}
        </p>
      )}
    </div>
  );
}
