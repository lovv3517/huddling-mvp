"use client";

// "현장에서 들은 것" 칸 (S9)
// 상태: 비어 있음 / 적는 중 / 저장됨 / 오류(숫자가 아님)
// 관리비, 포함 항목 체크 5개, 체크 안 한 항목의 한 달 금액, 전세면 대출 이자·보험료, 입주 가능일을 적어요. (decisions 8·9번)
// 관리비는 '방 정보'와 같은 값이에요. 여기서 바꿔도 '확인 필요'가 사라져요.
import { useActionState, useState } from "react";
import {
  COST_ITEMS,
  COST_ITEM_LABELS,
  fieldCostsEmpty,
  fieldCostsToFormValues,
  formatMoney,
  formatMoveIn,
  needsCheck,
  type CostItem,
  type FieldCostsFormValues,
  type Room,
} from "@/lib/rooms";
import { updateFieldCosts, type FieldCostsFormState } from "../actions";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../room-form";

const initialState: FieldCostsFormState = { status: "idle" };

export function FieldCostsSection({ room }: { room: Room }) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: FieldCostsFormState, formData: FormData) => {
      const next = await updateFieldCosts(room.id, prev, formData);
      if (next.status === "saved") setEditing(false);
      return next;
    },
    initialState,
  );

  const empty = fieldCostsEmpty(room);
  const isJeonse = room.contract_type === "jeonse";

  return (
    <section aria-labelledby="field-costs-title" className="flex flex-col gap-3 rounded-xl border border-black/10 p-4 dark:border-white/15">
      <div className="flex items-center justify-between gap-3">
        <h2 id="field-costs-title" className="text-base font-semibold">
          현장에서 들은 것
        </h2>
        {!editing && !empty && (
          <button type="button" onClick={() => setEditing(true)} className={`${secondaryButtonClass} h-9 px-3 text-sm`}>
            고치기
          </button>
        )}
      </div>

      {editing ? (
        <FieldCostsForm
          key={state.status === "error" ? "error" : "fresh"}
          values={state.status === "error" ? state.values : fieldCostsToFormValues(room)}
          errors={state.status === "error" ? (state.fieldErrors ?? {}) : {}}
          message={state.status === "error" ? state.message : undefined}
          isJeonse={isJeonse}
          pending={pending}
          formAction={formAction}
          onCancel={() => setEditing(false)}
        />
      ) : empty ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm opacity-70">
            방을 보러 가서 중개사에게 들은 관리비, 관리비에 포함된 항목, 입주 가능일을 적어 주세요.
          </p>
          <button type="button" onClick={() => setEditing(true)} className={`${secondaryButtonClass} h-11 text-sm`}>
            현장에서 들은 것 적기
          </button>
        </div>
      ) : (
        <>
          <Summary room={room} isJeonse={isJeonse} />
          {state.status === "saved" && (
            <p role="status" className="text-sm opacity-70">
              저장했어요
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Summary({ room, isJeonse }: { room: Room; isJeonse: boolean }) {
  const included = COST_ITEMS.filter((item) => room.included_items.includes(item));
  const separate = COST_ITEMS.filter((item) => !room.included_items.includes(item));
  const notYet = <span className="text-sm opacity-40">아직 안 적었어요</span>;
  return (
    <dl className="flex flex-col divide-y divide-black/10 text-sm dark:divide-white/15">
      <SummaryRow label="관리비">
        <span className="flex items-center gap-2">
          {needsCheck(room, "maintenance_fee") && room.maintenance_fee !== null && (
            <span className="rounded bg-amber-200 px-1.5 py-0.5 text-xs font-semibold text-amber-950 dark:bg-amber-400/30 dark:text-amber-100">
              확인 필요
            </span>
          )}
          {room.maintenance_fee !== null ? formatMoney(room.maintenance_fee) : notYet}
        </span>
      </SummaryRow>
      <SummaryRow label="관리비에 포함">
        {included.length > 0 ? included.map((item) => COST_ITEM_LABELS[item]).join(", ") : <span className="opacity-60">없음</span>}
      </SummaryRow>
      {separate.map((item) => (
        <SummaryRow key={item} label={`${COST_ITEM_LABELS[item]} (따로 냄)`}>
          {room.separate_costs[item] !== undefined ? `한 달 ${formatMoney(room.separate_costs[item])}` : notYet}
        </SummaryRow>
      ))}
      {isJeonse && (
        <SummaryRow label="대출 이자·보험료">
          {room.jeonse_monthly_interest !== null ? `한 달 ${formatMoney(room.jeonse_monthly_interest)}` : notYet}
        </SummaryRow>
      )}
      <SummaryRow label="입주 가능일">{room.move_in !== null ? formatMoveIn(room.move_in) : notYet}</SummaryRow>
    </dl>
  );
}

function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="shrink-0 opacity-60">{label}</dt>
      <dd className="text-right text-base tabular-nums">{children}</dd>
    </div>
  );
}

function FieldCostsForm({
  values,
  errors,
  message,
  isJeonse,
  pending,
  formAction,
  onCancel,
}: {
  values: FieldCostsFormValues;
  errors: Partial<Record<string, string>>;
  message?: string;
  isJeonse: boolean;
  pending: boolean;
  formAction: (formData: FormData) => void;
  onCancel: () => void;
}) {
  // 체크한 항목은 금액 칸을 숨기고, 체크를 풀면 금액 칸이 나타나요.
  const [included, setIncluded] = useState<CostItem[]>(values.included);
  const [moveInType, setMoveInType] = useState(values.move_in_type);
  const separate = COST_ITEMS.filter((item) => !included.includes(item));

  function toggle(item: CostItem, checked: boolean) {
    setIncluded((prev) => (checked ? [...prev, item] : prev.filter((i) => i !== item)));
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <MoneyField id="maintenance_fee" label="관리비 (한 달)" placeholder="7" defaultValue={values.maintenance_fee} error={errors.maintenance_fee} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">관리비에 포함된 항목</legend>
        <p className="text-sm opacity-60">체크하지 않은 항목은 따로 내는 돈이에요.</p>
        <div className="grid grid-cols-3 gap-2">
          {COST_ITEMS.map((item) => (
            <label
              key={item}
              className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-black/15 text-sm has-checked:border-foreground has-checked:bg-foreground has-checked:font-semibold has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 dark:border-white/20"
            >
              <input
                type="checkbox"
                name="included"
                value={item}
                checked={included.includes(item)}
                onChange={(e) => toggle(item, e.target.checked)}
                className="sr-only"
              />
              {COST_ITEM_LABELS[item]}
            </label>
          ))}
        </div>
      </fieldset>

      {separate.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium">따로 내는 돈 (한 달 예상 금액)</p>
          <div className="grid grid-cols-2 gap-3">
            {separate.map((item) => (
              <MoneyField
                key={item}
                id={`cost_${item}`}
                label={COST_ITEM_LABELS[item]}
                placeholder="2"
                defaultValue={values.costs[item]}
                error={errors[`cost_${item}`]}
              />
            ))}
          </div>
        </div>
      )}

      {isJeonse && (
        <MoneyField
          id="jeonse_monthly_interest"
          label="한 달 대출 이자·보험료"
          placeholder="45"
          defaultValue={values.jeonse_monthly_interest}
          error={errors.jeonse_monthly_interest}
        />
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">입주 가능일</legend>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["", "안 들었어요"],
              ["date", "날짜"],
              ["negotiable", "협의"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className="flex h-11 cursor-pointer items-center justify-center rounded-lg border border-black/15 text-sm has-checked:border-foreground has-checked:bg-foreground has-checked:font-semibold has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 dark:border-white/20"
            >
              <input
                type="radio"
                name="move_in_type"
                value={value}
                checked={moveInType === value}
                onChange={() => setMoveInType(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
        {moveInType === "date" && (
          <input
            type="date"
            name="move_in_date"
            aria-label="입주 가능 날짜"
            defaultValue={values.move_in_date}
            aria-invalid={errors.move_in ? true : undefined}
            className={inputClass}
          />
        )}
        {errors.move_in && <p className="text-sm text-red-600">{errors.move_in}</p>}
      </fieldset>

      {message && (
        <p role="alert" className="text-sm text-red-600">
          {message}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} disabled={pending} className={secondaryButtonClass}>
          그만두기
        </button>
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "저장하는 중…" : "저장하기"}
        </button>
      </div>
    </form>
  );
}

function MoneyField({
  id,
  label,
  placeholder,
  defaultValue,
  error,
}: {
  id: string;
  label: string;
  placeholder: string;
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
          defaultValue={defaultValue}
          placeholder={placeholder}
          maxLength={12}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${inputClass} pr-14 tabular-nums`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm opacity-60">만 원</span>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
