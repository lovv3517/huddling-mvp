"use client";

// 상태: 보기 / 고치는 중 / 저장됨
import { useActionState, useState } from "react";
import {
  contractLabel,
  formatArea,
  formatMoney,
  needsCheck,
  roomToFormValues,
  type AiField,
  type Room,
} from "@/lib/rooms";
import { updateRoom, type RoomFormState } from "../actions";
import {
  RoomFields,
  primaryButtonClass,
  secondaryButtonClass,
} from "../room-form";

const initialState: RoomFormState = { status: "idle" };

export function RoomEditor({
  room,
  readStatus,
  captureSection,
}: {
  room: Room;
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

  return (
    <div className="flex flex-col gap-6">
      {readStatus}
      {editing ? renderEditForm() : renderView()}
    </div>
  );

  function renderEditForm() {
    const values = state.status === "error" ? state.values : roomToFormValues(room);
    return (
      <form action={formAction} noValidate className="flex flex-col gap-6">
        <h1 className="text-2xl font-bold">방 정보 고치기</h1>
        <RoomFields
          values={values}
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
    return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <h1 className="min-w-0 break-words text-2xl font-bold">{room.name}</h1>
        <button type="button" onClick={() => setEditing(true)} className={`${secondaryButtonClass} h-10 shrink-0 px-4 text-sm`}>
          고치기
        </button>
      </div>

      {state.status === "saved" && (
        <p role="status" className="rounded-lg bg-black/5 px-4 py-3 text-sm dark:bg-white/10">
          저장했어요
        </p>
      )}

      {captureSection}

      <dl className="divide-y divide-black/10 border-y border-black/10 dark:divide-white/15 dark:border-white/15">
        <Row label="계약 형태" value={contractLabel(room.contract_type)} unconfirmed={check("contract_type")} />
        <Row label="보증금" value={room.deposit !== null ? formatMoney(room.deposit) : null} unconfirmed={check("deposit")} />
        <Row label="월세" value={room.monthly_rent !== null ? formatMoney(room.monthly_rent) : null} unconfirmed={check("monthly_rent")} />
        <Row label="관리비" value={room.maintenance_fee !== null ? formatMoney(room.maintenance_fee) : null} unconfirmed={check("maintenance_fee")} />
        <Row label="전용 면적" value={room.area_m2 !== null ? formatArea(room.area_m2) : null} unconfirmed={check("area_m2")} />
        <Row label="층" value={room.floor} unconfirmed={check("floor")} />
        <Row label="주소" value={room.address} unconfirmed={check("address")} />
        <Row label="원본 링크" value={room.source_url ? <SourceLink url={room.source_url} /> : null} />
      </dl>
    </div>
    );
  }
}

// unconfirmed: AI가 캡처에서 읽어 채운 뒤 아직 확인하지 않은 칸이에요. ('확인 필요')
function Row({
  label,
  value,
  unconfirmed = false,
}: {
  label: string;
  value: React.ReactNode;
  unconfirmed?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3.5">
      <dt className="flex shrink-0 flex-col items-start gap-1 text-sm">
        <span className="opacity-60">{label}</span>
        {unconfirmed && value !== null && (
          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-400/20 dark:text-amber-200">
            확인 필요
          </span>
        )}
      </dt>
      <dd className="min-w-0 break-all text-right text-base tabular-nums">
        {value ?? <span className="text-sm opacity-40">아직 안 적었어요</span>}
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
