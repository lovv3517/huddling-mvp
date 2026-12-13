"use client";

// 방 넣기·고치기에서 같이 쓰는 입력 칸이에요.
import type { RoomFieldErrors, RoomFormValues } from "@/lib/rooms";

export const inputClass =
  "h-12 w-full rounded-lg border border-black/15 bg-transparent px-3 text-base outline-none focus:border-foreground aria-invalid:border-red-600 dark:border-white/20";

export const primaryButtonClass =
  "flex h-12 items-center justify-center rounded-lg bg-foreground px-6 text-base font-semibold text-background disabled:opacity-40";

export const secondaryButtonClass =
  "flex h-12 items-center justify-center rounded-lg border border-black/15 px-6 text-base font-medium dark:border-white/20";

type Props = {
  values: RoomFormValues;
  fieldErrors?: RoomFieldErrors;
  message?: string;
  unconfirmed?: string[]; // AI가 채워서 아직 '확인 필요'인 칸 이름 (S6)
};

export function RoomFields({ values, fieldErrors = {}, message, unconfirmed = [] }: Props) {
  const flag = (field: string) => unconfirmed.includes(field);
  return (
    <div className="flex flex-col gap-5">
      <Field id="name" label="방 이름" error={fieldErrors.name}>
        <input
          id="name"
          name="name"
          type="text"
          defaultValue={values.name}
          placeholder="예) 역삼 3층 원룸"
          maxLength={100}
          autoComplete="off"
          aria-invalid={fieldErrors.name ? true : undefined}
          aria-describedby={fieldErrors.name ? "name-error" : undefined}
          className={inputClass}
        />
      </Field>

      <fieldset>
        <legend className="mb-2 flex items-center gap-2 text-sm font-medium">
          계약 형태
          {flag("contract_type") && <CheckBadge />}
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["monthly", "월세"],
              ["jeonse", "전세"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className="flex h-12 cursor-pointer items-center justify-center rounded-lg border border-black/15 text-base has-checked:border-foreground has-checked:bg-foreground has-checked:font-semibold has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 dark:border-white/20"
            >
              <input
                type="radio"
                name="contract_type"
                value={value}
                defaultChecked={values.contract_type === value}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
        {fieldErrors.contract_type && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {fieldErrors.contract_type}
          </p>
        )}
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <UnitField id="deposit" flagged={flag("deposit")} label="보증금" unit="만 원" value={values.deposit} error={fieldErrors.deposit} inputMode="numeric" placeholder="1000" />
        <UnitField id="monthly_rent" flagged={flag("monthly_rent")} label="월세" unit="만 원" value={values.monthly_rent} error={fieldErrors.monthly_rent} inputMode="numeric" placeholder="60" />
        <UnitField id="maintenance_fee" flagged={flag("maintenance_fee")} label="관리비" unit="만 원" value={values.maintenance_fee} error={fieldErrors.maintenance_fee} inputMode="numeric" placeholder="7" />
        <UnitField id="area_m2" flagged={flag("area_m2")} label="전용 면적" unit="㎡" value={values.area_m2} error={fieldErrors.area_m2} inputMode="decimal" placeholder="23" />
        <Field id="floor" label="층" flagged={flag("floor")} error={fieldErrors.floor}>
          <input id="floor" name="floor" type="text" defaultValue={values.floor} placeholder="3층" maxLength={30} className={inputClass} />
        </Field>
      </div>

      <Field id="address" label="주소 (대략이어도 돼요)" flagged={flag("address")} error={fieldErrors.address}>
        <input id="address" name="address" type="text" defaultValue={values.address} placeholder="예) 역삼동" maxLength={200} className={inputClass} />
      </Field>

      <Field
        id="source_url"
        label="원본 링크"
        hint="주소만 저장해요. 링크 속 내용은 가져오지 않아요."
        error={fieldErrors.source_url}
      >
        <input id="source_url" name="source_url" type="text" inputMode="url" defaultValue={values.source_url} placeholder="https://" maxLength={2000} autoComplete="off" className={inputClass} />
      </Field>

      {message && (
        <p role="alert" className="text-sm text-red-600">
          {message}
        </p>
      )}
    </div>
  );
}

// AI가 채워서 아직 확인하지 않은 칸 표시 (S6)
function CheckBadge() {
  return (
    <span className="rounded bg-amber-200 px-1.5 py-0.5 text-xs font-semibold text-amber-950 dark:bg-amber-400/30 dark:text-amber-100">
      확인 필요
    </span>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  flagged = false,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  flagged?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
        {label}
        {flagged && <CheckBadge />}
      </label>
      {children}
      {hint && !error && <p className="text-xs opacity-60">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function UnitField({
  id,
  label,
  unit,
  value,
  error,
  inputMode,
  placeholder,
  flagged,
}: {
  id: string;
  label: string;
  unit: string;
  value: string;
  error?: string;
  inputMode: "numeric" | "decimal";
  placeholder: string;
  flagged?: boolean;
}) {
  return (
    <Field id={id} label={label} error={error} flagged={flagged}>
      <div className="relative">
        <input
          id={id}
          name={id}
          type="text"
          inputMode={inputMode}
          defaultValue={value}
          placeholder={placeholder}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${inputClass} pr-14 text-right tabular-nums`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm opacity-60">
          {unit}
        </span>
      </div>
    </Field>
  );
}
