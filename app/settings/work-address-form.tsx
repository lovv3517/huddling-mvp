"use client";

// 회사 주소 칸 (S2)
// 상태: 주소 없음 / 주소 있음(보기) / 고치는 중 / 저장됨 / 오류
import { useActionState, useState } from "react";
import { useToast } from "@/app/toast";
import { WORK_ADDRESS_MAX } from "@/lib/profile";
import { saveWorkAddress, type WorkAddressState } from "./actions";
import { inputClass, primaryButtonClass, secondaryButtonClass, textButtonClass } from "../rooms/room-form";

const initialState: WorkAddressState = { status: "idle" };

export function WorkAddressForm({ address }: { address: string | null }) {
  // 주소가 없으면 처음부터 적는 칸을 보여 줘요.
  const [editing, setEditing] = useState(!address);
  const [toast, showToast] = useToast();
  const [state, formAction, pending] = useActionState(
    async (prev: WorkAddressState, formData: FormData) => {
      const next = await saveWorkAddress(prev, formData);
      if (next.status === "saved") {
        setEditing(false);
        showToast("저장했어요");
      }
      return next;
    },
    initialState,
  );

  return (
    <>
      {toast}
      {!editing && address ? renderView(address) : renderForm()}
    </>
  );

  function renderView(address: string) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 wrap-anywhere">{address}</p>
        <button type="button" onClick={() => setEditing(true)} className={textButtonClass}>
          수정
        </button>
      </div>
    );
  }

  function renderForm() {
    const value = state.status === "error" ? state.value : (address ?? "");
    const error = state.status === "error" ? state.message : undefined;

    return (
      <form action={formAction} noValidate className="flex flex-col gap-4">
        {!address && (
          <p className="text-muted">
            아직 회사 주소가 없어요. 한 번 적어 두면 모든 후보 방의 출퇴근을 이 주소 기준으로 봐요.
          </p>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="work_address" className="font-medium">
            회사(학교) 주소
          </label>
          <input
            id="work_address"
            name="work_address"
            type="text"
            defaultValue={value}
            placeholder="예) 서울 강남구 테헤란로 152"
            maxLength={WORK_ADDRESS_MAX}
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "work_address-error" : undefined}
            className={inputClass}
          />
          {error && (
            <p id="work_address-error" role="alert" className="text-error">
              {error}
            </p>
          )}
        </div>
        <div className={address ? "grid grid-cols-2 gap-2" : "grid"}>
          {address && (
            <button type="button" onClick={() => setEditing(false)} disabled={pending} className={secondaryButtonClass}>
              취소
            </button>
          )}
          <button type="submit" disabled={pending} className={primaryButtonClass}>
            {pending ? "저장하는 중…" : "저장"}
          </button>
        </div>
      </form>
    );
  }
}
