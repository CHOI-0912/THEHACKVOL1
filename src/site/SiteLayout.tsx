import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Plan } from '@shared/types';
import { api, useAuth, won } from '@/lib/api';

// 서버에 연결할 수 없을 때 요금제 화면에 표시하는 기본 요금표. 값은 서비스 명세에 기재된 임시 예시 가격이다.
export const FALLBACK_PLANS: Plan[] = [
  { id: 'free', name: 'Free', monthlyPrice: 0, maxKiosks: 1, aiMinutesPerMonth: 0, features: ['데모 키오스크 1대', '제한된 AI 체험'] },
  { id: 'standard', name: 'Standard', monthlyPrice: 49000, maxKiosks: 1, aiMinutesPerMonth: 0, features: ['매장 1개', '키오스크 1대', '기본 AI 안내', '기본 주문 분석'] },
  { id: 'pro', name: 'Pro', monthlyPrice: 149000, maxKiosks: 5, aiMinutesPerMonth: 0, features: ['키오스크 최대 5대', '고급 접근성 분석', '캐릭터 및 브랜드 설정', '확장된 AI 사용량'] },
  { id: 'enterprise', name: 'Enterprise', monthlyPrice: null, maxKiosks: 0, aiMinutesPerMonth: 0, features: ['프랜차이즈 지원', '다중 매장 관리', '맞춤형 연동'] },
];

export function useDemoAdmin() {
  const nav = useNavigate();
  const setAuth = useAuth((s) => s.setAuth);
  return async (role: 'owner' | 'platform' = 'owner') => {
    try {
      setAuth(await api('/auth/demo-login', { method: 'POST', body: { role } }));
      nav(role === 'platform' ? '/platform' : '/admin');
    } catch (e) {
      window.alert(e instanceof Error ? e.message : '데모 계정으로 진입하지 못했습니다.');
    }
  };
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const { token, logout } = useAuth();
  return (
    <div className="min-h-full bg-white text-gray-900">
      <header className="sticky top-0 z-20 border-b border-gray-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link to="/" className="text-2xl font-extrabold text-brand-red">
            TalKiosk
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium text-gray-700">
            <a href="/#features" className="hidden hover:text-brand-red sm:inline">
              핵심 기능
            </a>
            <Link to="/pricing" className="hover:text-brand-red">
              요금제
            </Link>
            <Link to="/demo" className="hover:text-brand-red">
              키오스크 체험
            </Link>
            {token ? (
              <>
                <Link to="/admin" className="rounded-md bg-navy px-3 py-1.5 text-white">
                  관리자 페이지
                </Link>
                <button onClick={logout} className="text-gray-500">
                  로그아웃
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="hover:text-brand-red">
                  로그인
                </Link>
                <Link to="/signup" className="rounded-md bg-brand-red px-3 py-1.5 text-white">
                  무료로 시작하기
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      {children}
      <footer className="border-t border-gray-100 bg-gray-50 py-8 text-center text-xs text-gray-500">
        <div>TalKiosk · 누구나 편하게, 말 한마디로 주문하세요.</div>
        <div className="mt-1">해커톤 출품용으로 제작한 서비스이며, 화면에 표시되는 매장과 브랜드는 가상의 예시입니다.</div>
      </footer>
    </div>
  );
}

export function PlanCards({ plans, onSelect }: { plans: Plan[]; onSelect: (p: Plan) => void }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
      {plans.map((p) => (
        <div key={p.id} className={`flex flex-col rounded-2xl border p-6 ${p.id === 'pro' ? 'border-brand-red shadow-lg' : 'border-gray-200'}`}>
          <div className="text-lg font-bold text-navy">{p.name}</div>
          <div className="mt-2 text-3xl font-extrabold">
            {p.monthlyPrice === null ? '별도 문의' : won(p.monthlyPrice)}
            {p.monthlyPrice !== null && <span className="text-sm font-medium text-gray-500"> / 월</span>}
          </div>
          <ul className="mt-4 flex-1 space-y-2 text-sm text-gray-700">
            {p.features.map((f) => (
              <li key={f} className="flex gap-2">
                <span className="text-brand-red">✓</span>
                {f}
              </li>
            ))}
          </ul>
          {/* 유료 요금제와 도입 문의는 그로블 판매 페이지에서 진행한다. */}
          <button onClick={() => (p.monthlyPrice === 0 ? onSelect(p) : window.open('https://www.groble.im/products/3ijd5d', '_blank', 'noopener'))} className={`mt-6 rounded-lg px-4 py-2.5 text-sm font-bold ${p.id === 'pro' ? 'bg-brand-red text-white' : 'bg-navy text-white'}`}>
            {p.monthlyPrice === null ? '도입 문의' : p.monthlyPrice === 0 ? '무료로 시작하기' : '그로블에서 구독하기'}
          </button>
        </div>
      ))}
    </div>
  );
}
