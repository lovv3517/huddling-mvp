"use client";

// 상태: 보기 / 고치는 중 / 저장됨
import { useActionState, useState } from "react";
import {
  contractLabel,
  formatArea,
  formatMoney,
  roomToFormValues,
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
  captureSection,
}: {
  room: Room;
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

  if (editing) {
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
        <Row label="계약 형태" value={contractLabel(room.contract_type)} />
        <Row label="보증금" value={room.deposit !== null ? formatMoney(room.deposit) : null} />
        <Row label="월세" value={room.monthly_rent !== null ? formatMoney(room.monthly_rent) : null} />
        <Row label="전용 면적" value={room.area_m2 !== null ? formatArea(room.area_m2) : null} />
        <Row label="층" value={room.floor} />
        <Row label="주소" value={room.address} />
        <Row label="원본 링크" value={room.source_url ? <SourceLink url={room.source_url} /> : null} />
      </dl>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3.5">
      <dt className="shrink-0 text-sm opacity-60">{label}</dt>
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
