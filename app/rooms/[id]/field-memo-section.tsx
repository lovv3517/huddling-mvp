"use client";

// "현장 메모" 칸 (S10, decisions 17번)
// 상태: 비어 있음 / 적는 중 / 저장됨
// 태그 4개(채광·소음·수압·곰팡이)마다 좋음 / 보통 / 나쁨을 눌러요. 같은 버튼을 다시 누르면 선택이 풀려요.
// 태그로 못 담은 것은 자유 글 한 칸에 적어요.
import { useActionState, useState } from "react";
import {
  FIELD_MEMO_MAX,
  FIELD_TAGS,
  FIELD_TAG_LABELS,
  TAG_VALUES,
  TAG_VALUE_LABELS,
  fieldMemoEmpty,
  fieldMemoToFormValues,
  isTagValue,
  type FieldMemoFormValues,
  type FieldTag,
  type Room,
} from "@/lib/rooms";
import { updateFieldMemo, type FieldMemoFormState } from "../actions";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../room-form";

const initialState: FieldMemoFormState = { status: "idle" };

export function FieldMemoSection({ room }: { room: Room }) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: FieldMemoFormState, formData: FormData) => {
      const next = await updateFieldMemo(room.id, prev, formData);
      if (next.status === "saved") setEditing(false);
      return next;
    },
    initialState,
  );

  const empty = fieldMemoEmpty(room);

  return (
    <section aria-labelledby="field-memo-title" className="flex flex-col gap-3 rounded-xl border border-black/10 p-4 dark:border-white/15">
      <div className="flex items-center justify-between gap-3">
        <h2 id="field-memo-title" className="text-base font-semibold">
          현장 메모
        </h2>
        {!editing && !empty && (
          <button type="button" onClick={() => setEditing(true)} className={`${secondaryButtonClass} h-9 px-3 text-sm`}>
            고치기
          </button>
        )}
      </div>

      {editing ? (
        <FieldMemoForm
          key={state.status === "error" ? "error" : "fresh"}
          values={state.status === "error" ? state.values : fieldMemoToFormValues(room)}
          message={state.status === "error" ? state.message : undefined}
          pending={pending}
          formAction={formAction}
          onCancel={() => setEditing(false)}
        />
      ) : empty ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm opacity-70">
            방을 보면서 채광, 소음, 수압, 곰팡이를 누르고 느낀 점을 짧게 적어 두세요.
          </p>
          <button type="button" onClick={() => setEditing(true)} className={`${secondaryButtonClass} h-11 text-sm`}>
            현장 메모 적기
          </button>
        </div>
      ) : (
        <>
          <Summary room={room} />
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

function Summary({ room }: { room: Room }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <dl className="grid grid-cols-4 gap-2 text-center">
        {FIELD_TAGS.map((tag) => {
          const value = room[tag];
          return (
            <div key={tag} className="flex flex-col gap-1 rounded-lg bg-black/5 py-2 dark:bg-white/10">
              <dt className="opacity-60">{FIELD_TAG_LABELS[tag]}</dt>
              <dd className={value ? "font-semibold" : "opacity-40"}>{value ? TAG_VALUE_LABELS[value] : "-"}</dd>
            </div>
          );
        })}
      </dl>
      {room.field_memo ? (
        <p className="whitespace-pre-wrap break-words text-base leading-7">{room.field_memo}</p>
      ) : (
        <p className="opacity-40">메모는 아직 안 적었어요</p>
      )}
    </div>
  );
}

function FieldMemoForm({
  values,
  message,
  pending,
  formAction,
  onCancel,
}: {
  values: FieldMemoFormValues;
  message?: string;
  pending: boolean;
  formAction: (formData: FormData) => void;
  onCancel: () => void;
}) {
  const [tags, setTags] = useState<Record<FieldTag, string>>({
    tag_light: values.tag_light,
    tag_noise: values.tag_noise,
    tag_water: values.tag_water,
    tag_mold: values.tag_mold,
  });
  const [memo, setMemo] = useState(values.field_memo);

  // 같은 버튼을 다시 누르면 선택이 풀려요.
  function press(tag: FieldTag, value: string) {
    setTags((prev) => ({ ...prev, [tag]: prev[tag] === value ? "" : value }));
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <p className="text-sm opacity-60">안 누른 항목은 비워 둬도 돼요. 다시 누르면 선택이 풀려요.</p>
        {FIELD_TAGS.map((tag) => (
          <div key={tag} role="group" aria-labelledby={`${tag}-label`} className="flex items-center gap-3">
            <span id={`${tag}-label`} className="w-14 shrink-0 text-sm font-medium">
              {FIELD_TAG_LABELS[tag]}
            </span>
            <input type="hidden" name={tag} value={tags[tag]} />
            <div className="grid flex-1 grid-cols-3 gap-2">
              {TAG_VALUES.map((value) => {
                const selected = isTagValue(tags[tag]) && tags[tag] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => press(tag, value)}
                    className={`h-11 rounded-lg border text-sm ${
                      selected
                        ? "border-foreground bg-foreground font-semibold text-background"
                        : "border-black/15 dark:border-white/20"
                    }`}
                  >
                    {TAG_VALUE_LABELS[value]}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="field_memo" className="text-sm font-medium">
          메모
        </label>
        <textarea
          id="field_memo"
          name="field_memo"
          rows={4}
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          maxLength={FIELD_MEMO_MAX}
          placeholder="예) 밤에 골목이 어두움, 벽지 바꿔도 된대"
          className={`${inputClass.replace("h-12 ", "")} py-3 leading-6`}
        />
        <p className="self-end text-xs tabular-nums opacity-50">
          {memo.length.toLocaleString("ko-KR")} / {FIELD_MEMO_MAX.toLocaleString("ko-KR")}자
        </p>
      </div>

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
