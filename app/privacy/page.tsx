// 개인정보 처리방침 한 장이에요. 받는 개인정보는 이메일 하나예요. (decisions 4번)
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "개인정보 처리방침 | 자취방 비교 노트" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-5 py-10">
      <h1 className="px-1 text-2xl leading-[1.3] font-bold">개인정보 처리방침</h1>
      <div className="card mt-6 flex flex-col gap-6">
        <section>
          <h2 className="mb-1 text-lg font-semibold">받는 정보</h2>
          <p>이메일 주소 하나만 받아요.</p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">쓰는 곳</h2>
          <p>로그인 링크를 보내고, 내가 적은 후보 방을 나만 볼 수 있게 하는 데만 써요. 광고나 홍보 메일은 보내지 않아요.</p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">보관 기간</h2>
          <p>계정을 지우면 이메일과 내가 적은 방, 메모, 캡처를 모두 바로 지워요.</p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">맡기는 곳</h2>
          <p>로그인과 데이터 저장은 Supabase(서울 지역 서버)에, 사이트 운영은 Vercel에 맡겨요.</p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">다른 사람에게 주는지</h2>
          <p>다른 사람이나 회사에 주지 않아요. 내가 적은 방은 나만 볼 수 있어요.</p>
        </section>
      </div>
      <p className="mt-6 px-1 text-muted">
        <Link href="/login" className="underline underline-offset-4">
          로그인 화면으로 돌아가기
        </Link>
      </p>
    </main>
  );
}
