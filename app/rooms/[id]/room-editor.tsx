"use client";

// 상태: 보기 / 고치는 중 / 저장됨
// 칸마다: 확인 필요(노란 표시 + "맞아요" 버튼) / 확인됨(표시 없음) (S6)
import { useActionState, useState, useTransition } from "react";
import {
  contractLabel,
  formatArea,
  formatMoney,
  needsCheck,
  roomToFormValues,
  type AiField,
  type Room,
} from "@/lib/rooms";
import {
  confirmAllRoomFields,
  confirmRoomField,
  updateRoom,
  type ConfirmResult,
  type RoomFormState,
} from "../actions";
import {
  RoomFields,
  primaryButtonClass,
  secondaryButtonClass,
} from "../room-form";
import { CommuteSection } from "./commute-section";
import { FieldCostsSection } from "./field-costs-section";
import { FieldMemoSection } from "./field-memo-section";

const initialState: RoomFormState = { status: "idle" };

export function RoomEditor({
  room,
  workAddress,
  readStatus,
  captureSection,
}: {
  room: Room;
  workAddress: string | null; // 회사 주소 (S2). 길찾기 열기(S8)에서 보여 줘요.
  readStatus?: React.ReactNode; // AI 캡처 읽기 안내 (S5). 고치는 중에도 같은 자리에 있어서 상태가 이어져요.
  captureSection?: React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: RoomFormState, formData: FormData) => {
      const next = await updateRoom(room.id, prev, formData);
      if (next.status === "saved") setEditing(false);
      return next;
    },
    initialState,
  );

  // "맞아요" / "모두 맞아요" (S6). 누르는 중인 버튼("all" 또는 칸 이름)을 기억해요.
  const [confirming, setConfirming] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [, startConfirm] = useTransition();

  function confirm(target: AiField | "all") {
    setConfirming(target);
    setConfirmError(null);
    startConfirm(async () => {
      let result: ConfirmResult;
      try {
        result =
          target === "all"
            ? await confirmAllRoomFields(room.id)
            : await confirmRoomField(room.id, target);
      } catch {
        result = { ok: false, message: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
      }
      if (!result.ok) setConfirmError(result.message);
      setConfirming(null);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {readStatus}
      {editing ? (
        <h1 className="text-2xl font-bold">방 정보 고치기</h1>
      ) : (
        <div className="flex items-start justify-between gap-4">
          <h1 className="min-w-0 break-words text-2xl font-bold">{room.name}</h1>
          <button type="button" onClick={() => setEditing(true)} className={`${secondaryButtonClass} h-10 shrink-0 px-4 text-sm`}>
            고치기
          </button>
        </div>
      )}

      {/* 캡처와 숫자를 대조할 수 있게 휴대폰에서는 캡처를 위에, 넓은 화면에서는 왼쪽에 둬요. (S6) */}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {captureSection && <div className="lg:sticky lg:top-6">{captureSection}</div>}
        {editing ? renderEditForm() : renderView()}
      </div>
    </div>
  );

  function renderEditForm() {
    const values = state.status === "error" ? state.values : roomToFormValues(room);
    return (
      <form action={formAction} noValidate className="flex flex-col gap-6">
        {room.unconfirmed_fields.length > 0 && (
          <p className="text-sm opacity-70">값을 바꿔서 저장하면 그 칸의 &apos;확인 필요&apos;가 사라져요.</p>
        )}
        <RoomFields
          values={values}
          unconfirmed={room.unconfirmed_fields}
          fieldErrors={state.status === "error" ? state.fieldErrors : undefined}
          message={state.status === "error" ? state.message : undefined}
        />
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

  function renderView() {
    const check = (field: AiField) => needsCheck(room, field);
    const rowProps = (field: AiField) => ({
      unconfirmed: check(field),
      onConfirm: () => confirm(field),
      confirming: confirming === field,
      disabled: confirming !== null,
    });
    const count = room.unconfirmed_fields.length;
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {state.status === "saved" && (
          <p role="status" className="rounded-lg bg-black/5 px-4 py-3 text-sm dark:bg-white/10">
            저장했어요
          </p>
        )}

        {count > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-amber-50 px-4 py-3 dark:bg-amber-400/10">
            <p className="text-sm leading-6">
              캡처와 맞는지 확인할 칸이 <strong className="tabular-nums">{count}개</strong> 있어요
            </p>
            <button
              type="button"
              onClick={() => confirm("all")}
              disabled={confirming !== null}
              className="h-10 shrink-0 rounded-lg bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-40"
            >
              {confirming === "all" ? "저장하는 중…" : "모두 맞아요"}
            </button>
          </div>
        )}

        {confirmError && (
          <p role="alert" className="text-sm text-red-600">
            {confirmError}
          </p>
        )}

        <dl className="divide-y divide-black/10 border-y border-black/10 dark:divide-white/15 dark:border-white/15">
          <Row label="계약 형태" value={contractLabel(room.contract_type)} {...rowProps("contract_type")} />
          <Row label="보증금" value={room.deposit !== null ? formatMoney(room.deposit) : null} {...rowProps("deposit")} />
          <Row label="월세" value={room.monthly_rent !== null ? formatMoney(room.monthly_rent) : null} {...rowProps("monthly_rent")} />
          <Row label="관리비" value={room.maintenance_fee !== null ? formatMoney(room.maintenance_fee) : null} {...rowProps("maintenance_fee")} />
          <Row label="전용 면적" value={room.area_m2 !== null ? formatArea(room.area_m2) : null} {...rowProps("area_m2")} />
          <Row label="층" value={room.floor} {...rowProps("floor")} />
          <Row label="주소" value={room.address} {...rowProps("address")} />
          <Row label="원본 링크" value={room.source_url ? <SourceLink url={room.source_url} /> : null} />
        </dl>

        {/* 출퇴근 (S7): 방 정보 고치기와 따로 적고 저장해요. */}
        <CommuteSection room={room} workAddress={workAddress} />

        {/* 현장에서 들은 것 (S9): 관리비는 위 '방 정보'와 같은 값이에요. */}
        <FieldCostsSection room={room} />

        {/* 현장 메모 (S10): 채광·소음·수압·곰팡이 태그와 자유 글 */}
        <FieldMemoSection room={room} />
      </div>
    );
  }
}

// unconfirmed: AI가 캡처에서 읽어 채운 뒤 아직 확인하지 않은 칸이에요. ('확인 필요')
function Row({
  label,
  value,
  unconfirmed = false,
  onConfirm,
  confirming = false,
  disabled = false,
}: {
  label: string;
  value: React.ReactNode;
  unconfirmed?: boolean;
  onConfirm?: () => void;
  confirming?: boolean;
  disabled?: boolean;
}) {
  const flagged = unconfirmed && value !== null;
  return (
    <div className={`flex items-center justify-between gap-4 py-3.5 ${flagged ? "-mx-3 bg-amber-50 px-3 dark:bg-amber-400/10" : ""}`}>
      <dt className="flex shrink-0 flex-col items-start gap-1 text-sm">
        <span className="opacity-60">{label}</span>
        {flagged && (
          <span className="rounded bg-amber-200 px-1.5 py-0.5 text-xs font-semibold text-amber-950 dark:bg-amber-400/30 dark:text-amber-100">
            확인 필요
          </span>
        )}
      </dt>
      <dd className="flex min-w-0 flex-col items-end gap-1.5 text-right">
        <span className="break-all text-base tabular-nums">
          {value ?? <span className="text-sm opacity-40">아직 안 적었어요</span>}
        </span>
        {flagged && onConfirm && (
          <button
            type="button"
            onClick={onConfirm}
            disabled={disabled}
            aria-label={`${label} 맞아요`}
            className="h-9 rounded-lg border border-black/20 bg-background px-3 text-sm font-medium disabled:opacity-40 dark:border-white/25"
          >
            {confirming ? "저장하는 중…" : "맞아요"}
          </button>
        )}
      </dd>
    </div>
  );
}

// 원본 링크는 저장한 글자를 그대로 보여 줘요. http(s) 주소일 때만 눌러서 열 수 있어요.
function SourceLink({ url }: { url: string }) {
  if (!/^https?:\/\//i.test(url)) return <>{url}</>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="text-sm underline underline-offset-4">
      {url}
    </a>
  );
}
