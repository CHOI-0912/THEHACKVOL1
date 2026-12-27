import { useState } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { BarChart3, CreditCard, LayoutDashboard, LogOut, MonitorSmartphone, Receipt, Settings, UtensilsCrossed } from 'lucide-react';
import { api, ApiError, useAuth } from '@/lib/api';
import { btnGhost, btnNavy, btnPrimary, useFetch } from './ui';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import MenuAdmin from './pages/MenuAdmin';
import Analytics from './pages/Analytics';
import SettingsPage from './pages/SettingsPage';
import Billing from './pages/Billing';

const NAV = [
  { to: '/admin', label: '대시보드', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: '주문 관리', icon: Receipt },
  { to: '/admin/menu', label: '메뉴 관리', icon: UtensilsCrossed },
  { to: '/admin/analytics', label: 'AI·접근성 분석', icon: BarChart3 },
  { to: '/admin/settings', label: '키오스크 설정', icon: Settings },
  { to: '/admin/billing', label: '구독·결제', icon: CreditCard },
];

function AuthGate() {
  const setAuth = useAuth((s) => s.setAuth);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const demoLogin = async () => {
    setBusy(true);
    try {
      setAuth(await api('/auth/demo-login', { method: 'POST', body: { role: 'owner' } }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '로그인에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-h-full items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <div className="text-2xl font-extrabold text-navy">
          TalKiosk <span className="text-brand-red">매장 관리자</span>
        </div>
        <p className="mt-3 text-sm text-gray-600">관리자 페이지를 이용하려면 로그인이 필요합니다.</p>
        <div className="mt-6 flex flex-col gap-3">
          <Link to="/login" className={btnNavy}>
            로그인
          </Link>
          <Link to="/signup" className={btnGhost}>
            회원가입
          </Link>
          <button onClick={demoLogin} disabled={busy} className={btnPrimary}>
            데모 관리자로 체험하기
          </button>
        </div>
        <p className="mt-3 text-xs text-gray-400">데모 관리자는 예시 매장의 데이터를 사용하며, 실제 결제는 이루어지지 않습니다.</p>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}

export default function AdminApp() {
  const { token, user, stores, storeId, setStoreId, logout } = useAuth();
  const health = useFetch<any>(token ? '/health' : null);
  if (!token) return <AuthGate />;
  if (!storeId)
    return (
      <div className="p-10 text-center text-gray-600">
        이 계정에 연결된 매장이 없습니다.
        <button onClick={logout} className={`${btnGhost} ml-3`}>
          로그아웃
        </button>
      </div>
    );
  const h = health.data;
  return (
    <div className="flex min-h-full bg-gray-50 text-gray-900">
      <aside className="flex w-56 shrink-0 flex-col bg-navy text-white">
        <Link to="/" className="px-5 py-5 text-xl font-extrabold">
          TalKiosk <span className="text-brand-yellow">Admin</span>
        </Link>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10'}`
              }
            >
              <n.icon size={18} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <a href={`/kiosk/${storeId}`} target="_blank" rel="noreferrer" className="mx-3 mb-2 flex items-center gap-2 rounded-lg bg-brand-red px-3 py-2.5 text-sm font-semibold">
          <MonitorSmartphone size={18} /> 키오스크 열기
        </a>
        <button onClick={logout} className="mx-3 mb-4 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-white/70 hover:bg-white/10">
          <LogOut size={18} /> 로그아웃
        </button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-6 py-3">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            매장
            <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className="rounded-md border border-gray-300 px-3 py-1.5 font-semibold text-navy">
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-center gap-2 text-xs">
            {health.error && <span className="rounded-full bg-red-100 px-2 py-1 font-semibold text-red-700">서버 연결 안 됨</span>}
            {h && (
              <>
                <span className={`rounded-full px-2 py-1 font-semibold ${h.db === 'demo' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-700'}`}>
                  데이터: {h.db === 'demo' ? '데모 저장소' : 'Supabase'}
                </span>
                <span className={`rounded-full px-2 py-1 font-semibold ${h.ai === 'demo' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-700'}`}>
                  AI: {h.ai === 'demo' ? '데모 모드' : '실제 연결'}
                </span>
              </>
            )}
            <span className="text-gray-500">{user?.email}</span>
          </div>
        </header>
        <main className="min-w-0 flex-1 space-y-5 p-6">
          <Routes>
            <Route index element={<Dashboard storeId={storeId} />} />
            <Route path="orders" element={<Orders storeId={storeId} />} />
            <Route path="menu" element={<MenuAdmin storeId={storeId} />} />
            <Route path="analytics" element={<Analytics storeId={storeId} />} />
            <Route path="settings" element={<SettingsPage storeId={storeId} />} />
            <Route path="billing" element={<Billing />} />
            <Route path="*" element={<div className="text-gray-500">존재하지 않는 페이지입니다.</div>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
