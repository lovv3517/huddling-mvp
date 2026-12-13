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
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../room-form";
import { DirectionsLinks } from "./directions-links";

const initialState: CommuteFormState = { status: "idle" };

// workAddress: 회사 주소(S2). 지도에서 길찾기 열기(S8)에서 보여 줘요.
export function CommuteSection({ room, workAddress }: { room: Room; workAddress: string | null }) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: CommuteFormState, formData: FormData) => {
      const next = await updateCommute(room.id, prev, formData);
      if (next.status === "saved") setEditing(false);
      return next;
    },
    initialState,
  );

  const summary = formatCommute(room.commute_minutes, room.commute_transfers);

  return (
    <section aria-labelledby="commute-title" className="flex flex-col gap-3 rounded-xl border border-black/10 p-4 dark:border-white/15">
      <div className="flex items-center justify-between gap-3">
        <h2 id="commute-title" className="text-base font-semibold">
          출퇴근
        </h2>
        {!editing && summary && (
          <button type="button" onClick={() => setEditing(true)} className={`${secondaryButtonClass} h-9 px-3 text-sm`}>
            고치기
          </button>
        )}
      </div>

      {editing ? (
        renderForm()
      ) : summary ? (
        <>
          <p className="text-lg font-medium tabular-nums">{summary}</p>
          {state.status === "saved" && (
            <p role="status" className="text-sm opacity-70">
              저장했어요
            </p>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm opacity-70">
            출퇴근 시간을 적어 주세요. 지도 앱에서 회사까지 대중교통으로 걸리는 시간을 보고 적으면 돼요.
          </p>
          <button type="button" onClick={() => setEditing(true)} className={`${secondaryButtonClass} h-11 text-sm`}>
            출퇴근 시간 적기
          </button>
        </div>
      )}

      {/* 지도에서 길찾기 열기 (S8): 지도에서 본 시간을 위 칸에 적어요. */}
      <DirectionsLinks roomAddress={room.address} workAddress={workAddress} />
    </section>
  );

  function renderForm() {
    const values = state.status === "error" ? state.values : commuteToFormValues(room);
    const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
    return (
      <form action={formAction} noValidate className="flex flex-col gap-4">
        <p className="text-sm opacity-70">대중교통 기준이에요. 둘 다 비우고 저장하면 지워져요.</p>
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
          <p role="alert" className="text-sm text-red-600">
            {state.message}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setEditing(false)} disabled={pending} className={secondaryButtonClass}>
            그만두기
          </button>
          <button type="submit" disabled={pending} className={primaryButtonClass}>
            {pending ? "저장하는 중…" : "저장하기"}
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
      <label htmlFor={id} className="text-sm font-medium">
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
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm opacity-60">{unit}</span>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
