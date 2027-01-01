"use client";

// 방 넣기·수정에서 같이 쓰는 입력 칸이에요.
import { CheckBadge } from "@/app/badges";
import { BuildingIcon } from "@/app/building-icon";
import { BUILDING_TYPES, BUILDING_TYPE_LABELS, type RoomFieldErrors, type RoomFormValues } from "@/lib/rooms";

// 모양은 app/globals.css에 있어요. (docs/design.md)
export const inputClass = "input";
export const primaryButtonClass = "btn btn-primary";
export const secondaryButtonClass = "btn btn-secondary";
export const smallButtonClass = "btn btn-secondary btn-small shrink-0";
export const textButtonClass = "btn btn-text";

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
        <legend className="mb-2 font-medium">건물 종류</legend>
        <div className="grid grid-cols-2 gap-2">
          {BUILDING_TYPES.map((type) => (
            <label key={type} className={`choice ${type === "other" ? "col-span-2" : "gap-1.5"}`}>
              <input
                type="radio"
                name="building_type"
                value={type}
                defaultChecked={values.building_type === type}
                className="sr-only"
              />
              <BuildingIcon type={type} size={24} />
              {BUILDING_TYPE_LABELS[type]}
            </label>
          ))}
        </div>
        {fieldErrors.building_type && (
          <p role="alert" className="mt-2 text-sm text-error">
            {fieldErrors.building_type}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-2 flex items-center gap-2 font-medium">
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
              className="choice"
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
          <p role="alert" className="mt-2 text-sm text-error">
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
        <p role="alert" className="text-sm text-error">
          {message}
        </p>
      )}
    </div>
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
      <label htmlFor={id} className="flex items-center gap-2 font-medium">
        {label}
        {flagged && <CheckBadge />}
      </label>
      {children}
      {hint && !error && <p className="text-sm text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-error">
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
          className={`${inputClass} pr-16 text-right tabular-nums`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted">
          {unit}
        </span>
      </div>
    </Field>
  );
}
