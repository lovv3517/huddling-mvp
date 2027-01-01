// 디자인을 정하는 동안만 쓰는 견본 페이지예요. 배포된 사이트에서는 열리지 않아요.
// 정한 값은 docs/design.md에 있어요.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "./lab.css";
import { CheckIcon, DashIcon } from "./icons";
import { RoomSample } from "./room-sample";

export const metadata: Metadata = {
  title: "디자인 견본",
  robots: { index: false },
};

export default function LabPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="lab-page">
      <div className="lab-wrap">
        <h1 className="lab-meta">디자인 견본: 방 보는 화면</h1>
        <RoomSample />

        <hr className="lab-rule" />

        <section>
          <h2 className="lab-heading">버튼</h2>
          <div className="lab-buttons">
            <button type="button" className="lab-primary">후보 방 넣기</button>
            <button type="button" className="lab-secondary">비교 표 보기</button>
          </div>
        </section>

        <section>
          <h2 className="lab-heading">카드</h2>
          <div className="lab-cards">
            <article className="lab-card">
              <div className="lab-cardTop">
                <h3>역삼 3층 원룸</h3>
                <span className="lab-badge lab-badge-check">확인 필요</span>
              </div>
              <p className="lab-price">한 달 <strong>72</strong>만 원</p>
              <p className="lab-meta">대중교통 35분 · 환승 1번</p>
            </article>
            <article className="lab-card">
              <div className="lab-cardTop">
                <h3>선릉역 앞 오피스텔</h3>
              </div>
              <p className="lab-price">한 달 <strong>85</strong>만 원</p>
              <p className="lab-meta">대중교통 20분 · 환승 없음</p>
            </article>
          </div>
        </section>

        <section>
          <h2 className="lab-heading">표</h2>
          <div className="lab-tableCard">
            <table className="lab-table">
              <thead>
                <tr>
                  <td />
                  <th scope="col">역삼 원룸</th>
                  <th scope="col">선릉 오피스텔</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">한 달 비용</th>
                  <td><strong>72</strong>만 원</td>
                  <td><strong>85</strong>만 원</td>
                </tr>
                <tr>
                  <th scope="row">인터넷</th>
                  <td><span className="lab-state"><CheckIcon />포함</span></td>
                  <td><span className="lab-state"><DashIcon />따로 2만 원</span></td>
                </tr>
                <tr>
                  <th scope="row">가스</th>
                  <td><span className="lab-state"><DashIcon />따로 3만 원</span></td>
                  <td className="lab-unknown">모름</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="lab-heading">배지</h2>
          <div className="lab-badges">
            <span className="lab-badge lab-badge-check">확인 필요</span>
            <span className="lab-badge lab-badge-monthly">월세</span>
            <span className="lab-badge lab-badge-jeonse">전세</span>
          </div>
        </section>
      </div>
    </main>
  );
}
