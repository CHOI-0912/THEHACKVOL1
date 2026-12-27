import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, useAuth, won } from '@/lib/api';

// 구독은 그로블(Groble)의 TalKiosk 판매 페이지에서 판매한다. 이용권의 이름과 가격은 그 판매 페이지의 선택지와 같다.
export const GROBLE_URL = 'https://www.groble.im/products/3ijd5d';
export const GROBLE_PASSES = [
  { name: 'TalKiosk - 1개월 이용권', price: 1000 },
  { name: 'TalKiosk - 3개월 이용권', price: 2500 },
  { name: 'TalKiosk - 6개월 이용권', price: 4000 },
  { name: 'TalKiosk - 12개월 이용권', price: 7000 },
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
            <a href={GROBLE_URL} target="_blank" rel="noopener noreferrer" className="hover:text-brand-red">
              요금제
            </a>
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

export function PassCards() {
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
      {GROBLE_PASSES.map((p) => (
        <div key={p.name} className="flex flex-col rounded-2xl border border-gray-200 p-6">
          <div className="text-lg font-bold text-navy">{p.name}</div>
          <div className="mt-2 flex-1 text-3xl font-extrabold">{won(p.price)}</div>
          <a href={GROBLE_URL} target="_blank" rel="noopener noreferrer" className="mt-6 rounded-lg bg-navy px-4 py-2.5 text-center text-sm font-bold text-white">
            그로블에서 결제
          </a>
        </div>
      ))}
    </div>
  );
}
