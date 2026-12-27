import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError, useAuth } from '@/lib/api';
import { SiteLayout, useDemoAdmin } from './SiteLayout';

const field = 'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-navy focus:outline-none';

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const setAuth = useAuth((s) => s.setAuth);
  const demo = useDemoAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (signup && password.length < 8) return setError('비밀번호는 8자 이상으로 입력해 주세요.');
    setBusy(true);
    try {
      const body = signup ? { email, password, storeName } : { email, password };
      const auth = await api(signup ? '/auth/signup' : '/auth/login', { method: 'POST', body });
      setAuth(auth);
      if (auth.user?.role === 'platform') nav('/platform');
      else nav(signup && params.get('plan') ? '/admin/billing' : '/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '요청을 처리하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SiteLayout>
      <div className="mx-auto max-w-md px-5 py-16">
        <h1 className="text-3xl font-extrabold text-navy">{signup ? '회원가입' : '로그인'}</h1>
        <p className="mt-2 text-sm text-gray-600">{signup ? '매장을 등록하고 TalKiosk 키오스크를 시작하세요.' : '매장 관리자 계정으로 로그인하세요.'}</p>
        <form onSubmit={submit} className="mt-8 space-y-4 text-sm">
          {signup && (
            <label className="block">
              매장 이름
              <input required value={storeName} onChange={(e) => setStoreName(e.target.value)} className={field} placeholder="예: 온버거 강남점" />
            </label>
          )}
          <label className="block">
            이메일
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} autoComplete="email" />
          </label>
          <label className="block">
            비밀번호
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} autoComplete={signup ? 'new-password' : 'current-password'} />
          </label>
          {error && <div className="rounded-md bg-red-50 p-3 text-red-700">{error}</div>}
          <button disabled={busy} className="w-full rounded-lg bg-brand-red py-3 font-bold text-white disabled:opacity-50">
            {signup ? '가입하고 시작하기' : '로그인'}
          </button>
        </form>
        <div className="mt-4 text-center text-sm text-gray-600">
          {signup ? (
            <>
              이미 계정이 있으신가요?{' '}
              <Link to="/login" className="font-semibold text-navy underline">
                로그인
              </Link>
            </>
          ) : (
            <>
              아직 계정이 없으신가요?{' '}
              <Link to="/signup" className="font-semibold text-navy underline">
                회원가입
              </Link>
            </>
          )}
        </div>
        <div className="mt-8 border-t pt-6 text-center">
          <p className="text-xs text-gray-500">가입하지 않고 예시 매장으로 둘러볼 수 있습니다.</p>
          <div className="mt-3 flex justify-center gap-2">
            <button onClick={() => demo('owner')} className="rounded-lg border border-navy px-4 py-2 text-sm font-semibold text-navy">
              데모 매장 관리자로 체험
            </button>
            <button onClick={() => demo('platform')} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">
              데모 서비스 운영자로 체험
            </button>
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
