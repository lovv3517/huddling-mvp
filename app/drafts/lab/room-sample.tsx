"use client";

// 방 보는 화면 견본이에요. 가짜 값이라 저장해도 아무 데도 남지 않아요.
import { useEffect, useState } from "react";
import { CheckIcon, DashIcon } from "./icons";

const TAGS = ["채광", "소음", "수압", "곰팡이"];
const LEVELS = ["좋음", "보통", "나쁨"];

export function RoomSample() {
  const [rentChecked, setRentChecked] = useState(false);
  const [tags, setTags] = useState<Record<string, string | null>>({ 채광: "좋음", 소음: "나쁨" });
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const needsCheck = !rentChecked && <span className="lab-badge lab-badge-check">확인 필요</span>;

  return (
    <div className="lab-room">
      <header>
        <h2 className="lab-title">역삼 3층 원룸</h2>
        <div className="lab-total">
          <p className="lab-price">
            한 달 <strong>72</strong>만 원
          </p>
          {needsCheck}
        </div>
        <p className="lab-meta">월세 60 + 관리비 7 + 전기 2 + 가스 3</p>
      </header>

      <section className="lab-card">
        <h3 className="lab-heading">방 정보</h3>
        <dl className="lab-rows">
          <div>
            <dt>월세</dt>
            <dd>
              60만 원 {needsCheck}
              {!rentChecked && (
                <button
                  type="button"
                  className="lab-small lab-small-icon"
                  aria-label="월세 맞아요"
                  title="맞아요"
                  onClick={() => {
                    setRentChecked(true);
                    setToast({ message: "월세를 확인했어요", id: Date.now() });
                  }}
                >
                  <CheckIcon />
                </button>
              )}
            </dd>
          </div>
          <div><dt>보증금</dt><dd>1,000만 원</dd></div>
          <div><dt>전용 면적</dt><dd>23㎡ · 약 7평</dd></div>
          <div><dt>출퇴근</dt><dd>대중교통 35분 · 환승 1번</dd></div>
        </dl>
      </section>

      <section className="lab-card">
        <h3 className="lab-heading">현장에서 들은 것</h3>
        <dl className="lab-rows">
          <div><dt>관리비</dt><dd>7만 원</dd></div>
          <div><dt>포함</dt><dd className="lab-list"><CheckIcon />수도, 인터넷, TV</dd></div>
          <div><dt>따로 냄</dt><dd className="lab-list"><DashIcon />전기 2만 원, 가스 3만 원</dd></div>
          <div><dt>입주 가능일</dt><dd className="lab-unknown">모름</dd></div>
        </dl>
      </section>

      <section className="lab-card">
        <h3 className="lab-heading">현장 메모</h3>
        <div className="lab-tags">
          {TAGS.map((tag) => (
            <div key={tag} role="group" aria-label={tag} className="lab-tag">
              <span>{tag}</span>
              <div className="lab-choices">
                {LEVELS.map((level) => {
                  const on = tags[tag] === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      className="lab-choice"
                      aria-pressed={on}
                      onClick={() => setTags({ ...tags, [tag]: on ? null : level })}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <label className="lab-field">
          메모
          <textarea rows={3} defaultValue="밤에 골목이 어두움" />
        </label>
        <button
          type="button"
          className="lab-primary lab-wide"
          onClick={() => setToast({ message: "저장했어요", id: Date.now() })}
        >
          저장
        </button>
      </section>

      <div role="status" className="lab-toast-area">
        {toast && <p key={toast.id} className="lab-toast">{toast.message}</p>}
      </div>
    </div>
  );
}
