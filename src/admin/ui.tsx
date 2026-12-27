import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError } from '@/lib/api';

export function useFetch<T = any>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      setData(await api<T>(path));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, loading, reload };
}

export function Card({ title, children, right, className = '' }: { title?: string; children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm ${className}`}>
      {(title || right) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-bold text-navy">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="mt-1 text-2xl font-extrabold text-navy">{value}</div>
      {sub && <div className="mt-1 text-xs text-gray-400">{sub}</div>}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      <div className="font-semibold">데이터를 불러오지 못했습니다.</div>
      <div className="mt-1">{message}</div>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 rounded-md bg-brand-red px-3 py-1.5 text-white">
          다시 시도
        </button>
      )}
    </div>
  );
}

export function Loading() {
  return <div className="p-6 text-sm text-gray-500">불러오는 중입니다...</div>;
}

export function Badge({ children, tone = 'gray' }: { children: ReactNode; tone?: 'gray' | 'red' | 'green' | 'yellow' | 'navy' }) {
  const tones = {
    gray: 'bg-gray-100 text-gray-700',
    red: 'bg-red-100 text-red-700',
    green: 'bg-green-100 text-green-700',
    yellow: 'bg-yellow-100 text-yellow-800',
    navy: 'bg-blue-100 text-navy',
  };
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function DemoSeedNote({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-2 text-sm text-yellow-900">
      이 화면의 수치에는 <b>예시 데이터</b>가 포함되어 있습니다. 예시 데이터는 실제 매장에서 측정한 결과가 아닙니다.
    </div>
  );
}

export const btn = 'rounded-md px-3 py-2 text-sm font-semibold transition disabled:opacity-50';
export const btnPrimary = `${btn} bg-brand-red text-white hover:bg-red-700`;
export const btnNavy = `${btn} bg-navy text-white hover:bg-navy-light`;
export const btnGhost = `${btn} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50`;
export const input = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-navy focus:outline-none';

export const num = (v: unknown, digits = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('ko-KR', { maximumFractionDigits: digits }) : '-';
export const pct = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? `${(v <= 1 ? v * 100 : v).toFixed(1)}%` : '-');
export const sec = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? `${Math.round(v)}초` : '-');

export const SCREEN_LABEL: Record<string, string> = {
  start: '주문 시작',
  menu: '메뉴 선택',
  set: '단품/세트',
  side: '사이드',
  drink: '음료',
  options: '추가 옵션',
  cart: '장바구니',
  confirm: '주문 확인',
  payMethod: '결제 수단',
  payment: '결제',
  done: '주문 완료',
};
