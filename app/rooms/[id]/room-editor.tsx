"use client";

// 상태: 보기 / 고치는 중 / 저장됨
// 칸마다: 확인 필요(분홍 배지 + "맞아요" 버튼) / 확인됨(표시 없음) (S6)
import { useActionState, useState, useTransition } from "react";
import {
  BUILDING_TYPE_LABELS,
  formatArea,
  formatMoney,
  needsCheck,
  roomToFormValues,
  type AiField,
  type Room,
} from "@/lib/rooms";
import { costBreakdown, formatTotal, monthlyCost } from "@/lib/compare";
import { Amount } from "@/app/amount";
import { CheckBadge, ContractBadge } from "@/app/badges";
import { BuildingIcon } from "@/app/building-icon";
import { CheckIcon } from "@/app/icons";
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
  smallButtonClass,
  textButtonClass,
} from "../room-form";
import { CommuteSection } from "./commute-section";
import { FieldCostsSection } from "./field-costs-section";
import { FieldMemoSection } from "./field-memo-section";
import { NotYet, Row, Rows } from "./rows";
import { useToast } from "@/app/toast";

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
  const [toast, showToast] = useToast();
  const [state, formAction, pending] = useActionState(
    async (prev: RoomFormState, formData: FormData) => {
      const next = await updateRoom(room.id, prev, formData);
      if (next.status === "saved") {
        setEditing(false);
        showToast("저장했어요");
      }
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
      if (result.ok) showToast("확인했어요");
      else setConfirmError(result.message);
      setConfirming(null);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {toast}
      {readStatus}
      {editing ? (
        <h1 className="px-1 text-2xl leading-[1.3] font-bold">방 정보 수정</h1>
      ) : (
        <header className="flex items-start justify-between gap-3 px-1 pb-2">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-2xl leading-[1.3] font-bold wrap-anywhere">{room.name}</h1>
            <MonthlyTotal room={room} />
          </div>
          {/* 종류 이름은 아래 '방 정보'에 글자로 있어요. */}
          <BuildingIcon type={room.building_type} size={96} />
        </header>
      )}

      {/* 캡처와 숫자를 대조할 수 있게 휴대폰에서는 캡처를 위에, 넓은 화면에서는 왼쪽에 둬요. (S6) */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        {captureSection && <div className="lg:sticky lg:top-6">{captureSection}</div>}
        {editing ? renderEditForm() : renderView()}
      </div>
    </div>
  );

  function renderEditForm() {
    const values = state.status === "error" ? state.values : roomToFormValues(room);
    return (
      <form action={formAction} noValidate className="card flex min-w-0 flex-col gap-6">
        {room.unconfirmed_fields.length > 0 && (
          <p className="text-muted">값을 바꿔서 저장하면 그 칸의 &apos;확인 필요&apos;가 사라져요.</p>
        )}
        <RoomFields
          values={values}
          unconfirmed={room.unconfirmed_fields}
          fieldErrors={state.status === "error" ? state.fieldErrors : undefined}
          message={state.status === "error" ? state.message : undefined}
        />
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
        <section aria-labelledby="room-info-title" className="card flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <h2 id="room-info-title" className="text-lg font-semibold">
              방 정보
            </h2>
            <button type="button" onClick={() => setEditing(true)} className={textButtonClass}>
              수정
            </button>
          </div>

          {count > 0 && (
            <div className="flex items-center justify-between gap-3">
              <p>
                캡처와 맞는지 확인할 칸이 <strong className="tabular-nums">{count}개</strong> 있어요
              </p>
              <button
                type="button"
                onClick={() => confirm("all")}
                disabled={confirming !== null}
                aria-label={confirming === "all" ? "모두 저장하는 중" : "모두 맞아요"}
                title="모두 맞아요"
                className={`${smallButtonClass} gap-1`}
              >
                모두
                <CheckIcon />
              </button>
            </div>
          )}

          {confirmError && (
            <p role="alert" className="text-error">
              {confirmError}
            </p>
          )}

          <Rows>
            <InfoRow label="건물 종류" value={room.building_type && BUILDING_TYPE_LABELS[room.building_type]} />
            <InfoRow label="계약 형태" value={room.contract_type ? <ContractBadge type={room.contract_type} /> : null} {...rowProps("contract_type")} />
            <InfoRow label="보증금" value={room.deposit !== null ? formatMoney(room.deposit) : null} {...rowProps("deposit")} />
            <InfoRow label="월세" value={room.monthly_rent !== null ? formatMoney(room.monthly_rent) : null} {...rowProps("monthly_rent")} />
            <InfoRow label="관리비" value={room.maintenance_fee !== null ? formatMoney(room.maintenance_fee) : null} {...rowProps("maintenance_fee")} />
            <InfoRow label="전용 면적" value={room.area_m2 !== null ? formatArea(room.area_m2) : null} {...rowProps("area_m2")} />
            <InfoRow label="층" value={room.floor} {...rowProps("floor")} />
            <InfoRow label="주소" value={room.address} {...rowProps("address")} />
            <InfoRow label="원본 링크" value={room.source_url ? <SourceLink url={room.source_url} /> : null} />
          </Rows>
        </section>

        {/* 출퇴근 (S7): 방 정보 수정과 따로 적고 저장해요. */}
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
function InfoRow({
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
    <Row label={label}>
      {/* 좁으면 배지가 값 아래로 내려가고, "맞아요"(체크 아이콘)는 늘 오른쪽에 있어요. */}
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">
        <span className="wrap-anywhere">{value ?? <NotYet />}</span>
        {flagged && <CheckBadge />}
      </span>
      {flagged && onConfirm && (
        <button
          type="button"
          onClick={onConfirm}
          disabled={disabled}
          aria-label={confirming ? `${label} 저장하는 중` : `${label} 맞아요`}
          title="맞아요"
          className={`${smallButtonClass} w-11 px-0`}
        >
          <CheckIcon />
        </button>
      )}
    </Row>
  );
}

// 한 달 실제 비용과 내역. 계산은 비교 표(S11)와 같은 것을 써요.
function MonthlyTotal({ room }: { room: Room }) {
  const cost = monthlyCost(room);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <p className="tabular-nums">
          한 달{" "}
          {cost.total === null ? (
            <NotYet>모름</NotYet>
          ) : (
            <Amount text={formatTotal(cost)} />
          )}
        </p>
        {cost.needsCheck && <CheckBadge />}
      </div>
      {cost.parts.length > 0 && <p className="text-muted tabular-nums">{costBreakdown(cost)}</p>}
      {cost.missing.length > 0 && <p className="text-muted">{cost.missing.join(", ")}</p>}
    </div>
  );
}

// 원본 링크는 저장한 글자를 그대로 보여 줘요. http(s) 주소일 때만 눌러서 열 수 있어요.
function SourceLink({ url }: { url: string }) {
  if (!/^https?:\/\//i.test(url)) return <>{url}</>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">
      {url}
    </a>
  );
}
