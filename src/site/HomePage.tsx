import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Accessibility, BarChart3, HandHelping, Mic, MousePointerClick } from 'lucide-react';
import { PricingSection } from './PricingPage';
import { SiteLayout, useDemoAdmin } from './SiteLayout';

const FEATURES = [
  { icon: Mic, title: '실시간 음성 주문', text: '매장 직원에게 말하듯이 주문하면 됩니다. 안내원이 말하는 도중에도 끼어들어서 주문을 바꿀 수 있습니다.' },
  { icon: MousePointerClick, title: '화면을 직접 조작하는 AI 안내원', text: '안내원 캐릭터가 실제 키오스크 버튼으로 이동해서 대신 눌러 줍니다. 사용자는 어떤 버튼이 눌리는지 눈으로 확인할 수 있습니다.' },
  { icon: HandHelping, title: '능동적 도움 제안', text: '한 화면에서 오래 머물거나 같은 화면을 반복해서 오가면 안내원이 먼저 도움을 제안합니다. 마이크는 사용자가 도움 버튼을 눌러야 켜집니다.' },
  { icon: Accessibility, title: '적응형 접근성 UI', text: '도움 모드에서는 글씨와 버튼이 커지고, 한 화면에 표시되는 메뉴의 수가 줄어들며, 어려운 외래어에 쉬운 설명이 추가됩니다.' },
  { icon: BarChart3, title: '매장별 주문 행동 분석', text: '어느 화면에서 손님이 막히는지, 터치 주문과 AI 보조 주문이 어떻게 다른지를 실제로 수집한 데이터로 확인할 수 있습니다.' },
];

const FAQ = [
  { q: '기존 키오스크를 교체해야 하나요?', a: 'TalKiosk는 웹 브라우저에서 동작하는 키오스크 화면입니다. 현재 버전은 브라우저를 실행할 수 있는 세로형 화면 기기를 기준으로 제작되었으며, 기존 키오스크 장비나 POS와의 연동은 Enterprise 요금제에서 별도로 협의해야 합니다.' },
  { q: '손님의 음성이 저장되나요?', a: '손님의 원본 음성은 기본적으로 저장하지 않습니다. 분석에는 화면 이동과 버튼 입력 같은 익명 행동 기록만 사용하며, 주문이 끝나면 대화 내용과 마이크 연결을 정리합니다.' },
  { q: 'AI가 마음대로 결제하지는 않나요?', a: 'AI 안내원에게는 결제를 승인하는 권한이 없습니다. 결제 화면으로 넘어가기 전에 반드시 주문 내용을 보여 주고, 손님이 직접 확인해야만 다음 단계로 진행됩니다.' },
  { q: '음성 주문을 원하지 않는 손님은 어떻게 하나요?', a: '기본 화면은 일반 키오스크와 동일하게 터치로 동작합니다. 도움 기능은 손님이 원할 때에만 켜지며, 도움을 받는 중에도 언제든지 직접 터치할 수 있습니다.' },
  { q: '인터넷 연결이 끊기면 어떻게 되나요?', a: 'AI 연결이 끊기더라도 장바구니는 그대로 유지되며, 터치 주문을 계속할 수 있습니다.' },
  { q: 'AI 사용량에 제한이 있나요?', a: '요금제마다 AI 사용량 한도가 있습니다. 한도는 관리자 설정에서 확인할 수 있으며, 무제한 사용은 보장하지 않습니다.' },
];

function KioskFrame() {
  return (
    <div className="mx-auto w-[300px] rounded-[2rem] border-[10px] border-brand-dark bg-brand-dark shadow-2xl sm:w-[340px]">
      <div className="overflow-hidden rounded-[1.3rem] bg-white" style={{ aspectRatio: '9 / 16' }}>
        <iframe src="/demo" title="TalKiosk 키오스크 체험" className="h-full w-full border-0" allow="microphone" />
      </div>
    </div>
  );
}

export default function HomePage() {
  const { hash } = useLocation();
  const demo = useDemoAdmin();
  const [open, setOpen] = useState<number | null>(0);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  return (
    <SiteLayout>
      {/* 1. Hero */}
      <section className="bg-gradient-to-b from-yellow-50 to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-2">
          <div>
            <div className="inline-block rounded-full bg-brand-yellow px-3 py-1 text-xs font-bold text-brand-dark">패스트푸드 매장을 위한 AI 주문 안내</div>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight text-navy sm:text-5xl">
              누구나 편하게,
              <br />
              <span className="text-brand-red">말 한마디로</span> 주문하세요.
            </h1>
            <p className="mt-5 text-lg text-gray-600">
              TalKiosk는 키오스크가 어려운 손님을 위해서 AI 안내원이 화면을 대신 눌러 주는 주문 서비스입니다. 손님은 매장 직원과 이야기하듯이 주문하고, 언제든지 직접 터치하거나 말을 끊고 주문을 바꿀 수 있습니다.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/demo" className="rounded-xl bg-brand-red px-6 py-3.5 text-lg font-bold text-white shadow hover:bg-red-700">
                무료 체험하기
              </Link>
              <a href="https://www.groble.im/products/3ijd5d" target="_blank" rel="noopener noreferrer" className="rounded-xl border-2 border-navy px-6 py-3.5 text-lg font-bold text-navy hover:bg-navy hover:text-white">
                도입 문의
              </a>
            </div>
            <p className="mt-4 text-sm text-gray-500">오른쪽 화면은 실제로 동작하는 키오스크입니다. 회원가입 없이 바로 눌러 볼 수 있습니다.</p>
          </div>
          <KioskFrame />
        </div>
      </section>

      {/* 2. 문제 소개 */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-3xl font-extrabold text-navy">키오스크 앞에서 망설이는 손님이 있습니다</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 p-6">
            <h3 className="text-xl font-bold text-brand-red">복잡한 키오스크의 접근성 문제</h3>
            <p className="mt-3 text-gray-600">
              작은 글씨, 여러 단계로 나뉜 옵션 선택, 낯선 외래어 메뉴명은 노약자와 디지털 기기에 익숙하지 않은 손님에게 큰 부담이 됩니다. 뒤에 줄이 생기면 주문을 포기하고 돌아서는 경우도 생깁니다.
            </p>
          </div>
          <div className="rounded-2xl border border-gray-200 p-6">
            <h3 className="text-xl font-bold text-brand-red">직원의 반복적인 주문 지원 부담</h3>
            <p className="mt-3 text-gray-600">
              손님이 키오스크에서 막히면 직원이 조리나 응대를 멈추고 나와서 도와야 합니다. 바쁜 시간대일수록 이러한 지원 요청이 매장 운영에 부담이 됩니다.
            </p>
          </div>
        </div>
      </section>

      {/* 3. 핵심 기능 */}
      <section id="features" className="bg-gray-50 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center text-3xl font-extrabold text-navy">핵심 기능</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl bg-white p-6 shadow-sm">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-red text-white">
                  <f.icon size={24} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-navy">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. 실제 서비스 체험 */}
      <section className="mx-auto max-w-6xl px-5 py-16 text-center">
        <h2 className="text-3xl font-extrabold text-navy">지금 바로 체험해 보세요</h2>
        <p className="mx-auto mt-3 max-w-2xl text-gray-600">
          회원가입 없이 예시 패스트푸드 매장의 키오스크를 전체 화면으로 사용해 볼 수 있습니다. 화면 오른쪽 아래의 도움 버튼을 누르면 안내원이 등장합니다.
        </p>
        <Link to="/demo" className="mt-6 inline-block rounded-xl bg-brand-red px-8 py-4 text-lg font-bold text-white shadow hover:bg-red-700">
          키오스크 데모 실행
        </Link>
        <p className="mt-3 text-xs text-gray-500">데모는 예시 매장의 데이터를 사용하며, 결제는 가상 카드 단말기로 진행되어 실제로 결제되지 않습니다.</p>
      </section>

      {/* 5. 관리자 대시보드 미리보기 */}
      <section className="bg-navy py-16 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold">매장 관리자 대시보드</h2>
            <p className="mt-4 text-white/80">
              오늘의 매출과 주문, 메뉴와 품절 관리, 키오스크 설정, 그리고 손님이 어느 화면에서 어려움을 겪는지를 한곳에서 확인할 수 있습니다. 데모 키오스크에서 방금 완료한 주문도 관리자 화면에 바로 기록됩니다.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-white/80">
              <li>· 매출, 주문 수, 평균 주문 소요 시간, AI 이용률</li>
              <li>· 메뉴 가격 수정과 품절 처리 (키오스크에 반영)</li>
              <li>· 일반 터치 주문과 AI 보조 주문의 비교 분석</li>
              <li>· 주문 내역 검색과 CSV 다운로드</li>
            </ul>
            <button onClick={() => demo('owner')} className="mt-7 rounded-xl bg-brand-yellow px-6 py-3 font-bold text-brand-dark">
              데모 관리자 화면 열기
            </button>
          </div>
          <div className="rounded-2xl bg-white p-4 text-gray-800 shadow-xl" aria-hidden>
            <div className="flex gap-3">
              <div className="w-24 shrink-0 space-y-2 rounded-lg bg-navy p-3">
                {['대시보드', '주문 관리', '메뉴 관리', '분석', '설정', '구독'].map((t, i) => (
                  <div key={t} className={`rounded px-2 py-1 text-[10px] ${i === 0 ? 'bg-white/20 text-white' : 'text-white/60'}`}>
                    {t}
                  </div>
                ))}
              </div>
              <div className="flex-1 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {['오늘의 매출', '주문 수', 'AI 이용률'].map((t) => (
                    <div key={t} className="rounded-lg border border-gray-200 p-2">
                      <div className="text-[10px] text-gray-500">{t}</div>
                      <div className="mt-1 h-4 w-14 rounded bg-gray-200" />
                    </div>
                  ))}
                </div>
                <div className="flex h-28 items-end gap-1.5 rounded-lg border border-gray-200 p-3">
                  {[30, 45, 60, 85, 70, 50, 65, 90, 55, 40].map((h, i) => (
                    <div key={i} className="flex-1 rounded-t bg-navy/70" style={{ height: `${h}%` }} />
                  ))}
                </div>
                <div className="text-center text-[10px] text-gray-400">화면 구성을 보여 주는 그림이며, 실제 수치가 아닙니다.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. 요금제 */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-3xl font-extrabold text-navy">요금제</h2>
        <div className="mt-10">
          <PricingSection />
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="text-center text-3xl font-extrabold text-navy">자주 묻는 질문</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((f, i) => (
              <div key={f.q} className="rounded-xl border border-gray-200 bg-white">
                <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold text-navy">
                  {f.q}
                  <span className="text-xl text-brand-red">{open === i ? '−' : '+'}</span>
                </button>
                {open === i && <p className="px-5 pb-5 text-sm leading-relaxed text-gray-600">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. 도입 문의 및 회원가입 */}
      <section id="contact" className="mx-auto max-w-4xl px-5 py-16 text-center">
        <h2 className="text-3xl font-extrabold text-navy">우리 매장에 도입해 보세요</h2>
        <p className="mx-auto mt-3 max-w-2xl text-gray-600">
          도입 문의와 구독 신청은 그로블(Groble)의 TalKiosk 판매 페이지에서 받고 있습니다. 아래 버튼을 누르면 판매 페이지로 이동합니다.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a href="https://www.groble.im/products/3ijd5d" target="_blank" rel="noopener noreferrer" className="rounded-xl bg-brand-red px-8 py-4 text-lg font-bold text-white">
            도입 문의 및 구독 신청
          </a>
          <Link to="/pricing" className="rounded-xl border-2 border-navy px-8 py-4 text-lg font-bold text-navy">
            요금제 자세히 보기
          </Link>
        </div>
        <p className="mt-4 text-xs text-gray-500">도입 문의와 구독 결제는 그로블(Groble)의 TalKiosk 판매 페이지에서 진행됩니다.</p>
      </section>
    </SiteLayout>
  );
}
