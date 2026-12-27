import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { PlanId } from '@shared/types';
import type { PlatformOverview, PlatformStoreRow } from '../../server/api-types';
import { api, ApiError, useAuth, won } from '@/lib/api';
import { Badge, Card, ErrorBox, Loading, Stat, btnGhost, btnNavy, input, num, pct, useFetch } from '@/admin/ui';
import { asArray } from '@/admin/pages/Orders';
import { MODE_LABEL } from '@/admin/pages/Billing';
import { useDemoAdmin } from './SiteLayout';

const PLAN_IDS: PlanId[] = ['free', 'standard', 'pro', 'enterprise'];
const PLAN_NAME: Record<string, string> = { free: 'Free', standard: 'Standard', pro: 'Pro', enterprise: 'Enterprise' };
const SUB_LABEL: Record<string, string> = { active: '이용 중', past_due: '결제 실패', cancelled: '해지', none: '구독 없음' };

export default function PlatformPage() {
  const { token, user, logout } = useAuth();
  const demo = useDemoAdmin();
  const isPlatform = !!token && user?.role === 'platform';
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const overview = useFetch<PlatformOverview>(isPlatform ? '/platform/overview' : null);
  const stores = useFetch<any>(isPlatform ? `/platform/stores${search ? `?q=${encodeURIComponent(search)}` : ''}` : null);
  const errors = useFetch<any>(isPlatform ? '/platform/errors' : null);
  const [msg, setMsg] = useState<string | null>(null);

  if (!isPlatform)
    return (
      <div className="flex min-h-full items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="text-2xl font-extrabold text-navy">서비스 운영자 페이지</div>
          <p className="mt-3 text-sm text-gray-600">
            {token ? '현재 계정에는 서비스 운영자 권한이 없습니다. 매장 관리자 계정으로는 이 페이지에 접근할 수 없습니다.' : '서비스 운영자 계정으로 로그인해야 접근할 수 있습니다.'}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button onClick={() => demo('platform')} className={btnNavy}>
              데모 서비스 운영자로 체험하기
            </button>
            {token ? (
              <Link to="/admin" className={btnGhost}>
                매장 관리자 페이지로 이동
              </Link>
            ) : (
              <Link to="/login" className={btnGhost}>
                로그인
              </Link>
            )}
          </div>
        </div>
      </div>
    );

  const patch = async (row: PlatformStoreRow, body: Record<string, unknown>) => {
    try {
      await api(`/platform/stores/${row.storeId}/subscription`, { method: 'PATCH', body });
      setMsg(null);
      stores.reload();
      overview.reload();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : '변경하지 못했습니다.');
    }
  };

  const o = overview.data;
  const rows = asArray<PlatformStoreRow>(stores.data, 'stores');
  const errs = asArray<any>(errors.data, 'errors');

  return (
    <div className="min-h-full bg-gray-50 text-gray-900">
      <header className="flex items-center justify-between bg-navy px-6 py-4 text-white">
        <Link to="/" className="text-xl font-extrabold">
          TalKiosk <span className="text-brand-yellow">Platform</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-white/70">{user?.email}</span>
          <button onClick={logout} className="rounded-md bg-white/10 px-3 py-1.5">
            로그아웃
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl space-y-5 p-6">
        <h1 className="text-2xl font-extrabold text-navy">서비스 운영 현황</h1>
        {overview.error && <ErrorBox message={overview.error} onRetry={overview.reload} />}
        {!o && overview.loading && <Loading />}
        {o && (
          <>
            {o.includesDemoSeed && (
              <div className="rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-2 text-sm text-yellow-900">
                이 화면의 수치에는 <b>예시 데이터</b>(예시 매장과 예시 구독)가 포함되어 있습니다. 실제 사업 실적이 아닙니다.
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat label="전체 가입 매장 수" value={`${num(o.totalStores)}곳`} />
              <Stat label="활성 매장 수" value={`${num(o.activeStores)}곳`} />
              <Stat label="등록 키오스크 수" value={`${num(o.kiosks)}대`} />
              <Stat label="월 반복 매출 (MRR)" value={won(o.mrr)} />
              <Stat label="구독 해지율" value={pct(o.churnRate)} />
              <Stat label="결제 실패" value={`${num(o.failedPayments.length)}건`} />
              <Stat label="전체 AI API 예상 비용" value={`$${num(o.totalAiCost, 3)}`} sub="추정치이며 실제 청구 금액과 다를 수 있습니다" />
            </div>
            <div className="grid gap-5 lg:grid-cols-3">
              <Card title="요금제별 가입 현황">
                <ul className="space-y-2 text-sm">
                  {PLAN_IDS.map((id) => (
                    <li key={id} className="flex justify-between border-b pb-2 last:border-0">
                      <span>{PLAN_NAME[id]}</span>
                      <span className="font-semibold">{num(o.planCounts?.[id] ?? 0)}곳</span>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card title="매장별 AI 사용 시간과 예상 원가" className="lg:col-span-2">
                {o.aiByStore.length === 0 ? (
                  <div className="text-sm text-gray-500">아직 기록된 AI 사용량이 없습니다.</div>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="border-b text-xs text-gray-500">
                      <tr>
                        <th className="py-2">매장</th>
                        <th>AI 사용 시간</th>
                        <th>예상 원가</th>
                      </tr>
                    </thead>
                    <tbody>
                      {o.aiByStore.map((a) => (
                        <tr key={a.storeId} className="border-b last:border-0">
                          <td className="py-2">{a.storeName}</td>
                          <td>{num(a.seconds / 60, 1)}분</td>
                          <td>${num(a.estimatedCost, 3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Card>
            </div>
            <Card title="결제 실패 현황">
              {o.failedPayments.length === 0 ? (
                <div className="text-sm text-gray-500">결제 실패 내역이 없습니다.</div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-xs text-gray-500">
                    <tr>
                      <th className="py-2">일시</th>
                      <th>조직</th>
                      <th>플랜</th>
                      <th>금액</th>
                      <th>구분</th>
                      <th>사유</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.failedPayments.map((p) => (
                      <tr key={p.id} className="border-b last:border-0">
                        <td className="py-2">{new Date(p.createdAt).toLocaleString('ko-KR')}</td>
                        <td>{p.organizationId}</td>
                        <td>{PLAN_NAME[p.planId] ?? p.planId}</td>
                        <td>{won(p.amount)}</td>
                        <td>{MODE_LABEL[p.mode] ?? p.mode}</td>
                        <td>{p.failReason ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </>
        )}

        <Card
          title="매장 검색 및 구독 권한 관리"
          right={
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(q.trim());
              }}
              className="flex gap-2"
            >
              <input className={`${input} w-56`} placeholder="매장명 또는 이메일" value={q} onChange={(e) => setQ(e.target.value)} />
              <button className={btnNavy}>검색</button>
            </form>
          }
        >
          {msg && <div className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{msg}</div>}
          {stores.error && <ErrorBox message={stores.error} onRetry={stores.reload} />}
          {stores.data && rows.length === 0 && <div className="text-sm text-gray-500">조건에 해당하는 매장이 없습니다.</div>}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b text-xs text-gray-500">
                  <tr>
                    <th className="py-2">매장</th>
                    <th>관리자</th>
                    <th>요금제</th>
                    <th>구독 상태</th>
                    <th>키오스크</th>
                    <th>서비스 이용 상태</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.storeId} className="border-b last:border-0">
                      <td className="py-2 font-semibold">
                        {r.storeName} {r.isDemoSeed && <Badge tone="yellow">예시</Badge>}
                      </td>
                      <td>{r.ownerEmail ?? '-'}</td>
                      <td>
                        <select value={r.planId} onChange={(e) => patch(r, { planId: e.target.value })} className="rounded-md border border-gray-300 px-2 py-1">
                          {PLAN_IDS.map((id) => (
                            <option key={id} value={id}>
                              {PLAN_NAME[id]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <Badge tone={r.subscriptionStatus === 'active' ? 'green' : r.subscriptionStatus === 'past_due' ? 'red' : 'gray'}>{SUB_LABEL[r.subscriptionStatus] ?? r.subscriptionStatus}</Badge>
                      </td>
                      <td>{num(r.kiosks)}대</td>
                      <td>
                        <button onClick={() => patch(r, { serviceActive: !r.serviceActive })} title="눌러서 서비스 이용 상태를 변경합니다">
                          {r.serviceActive ? <Badge tone="green">이용 가능</Badge> : <Badge tone="red">이용 중지</Badge>}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="서비스 오류 로그">
          {errors.error && <ErrorBox message={errors.error} onRetry={errors.reload} />}
          {errors.data && errs.length === 0 && <div className="text-sm text-gray-500">기록된 오류가 없습니다.</div>}
          {errs.length > 0 && (
            <ul className="max-h-80 space-y-2 overflow-y-auto text-sm">
              {errs.map((e, i) => (
                <li key={e.id ?? i} className="rounded-md border border-gray-200 p-2">
                  <span className="mr-2 text-xs text-gray-400">{e.at || e.createdAt ? new Date(e.at ?? e.createdAt).toLocaleString('ko-KR') : ''}</span>
                  {e.storeId && <Badge>{e.storeId}</Badge>} <span className="font-mono text-xs">{e.message ?? JSON.stringify(e)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </main>
    </div>
  );
}
