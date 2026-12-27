import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Plan } from '@shared/types';
import type { BillingActionResponse, PlansResponse, SubscriptionPayment, SubscriptionView } from '../../../server/api-types';
import { api, ApiError, useAuth, won } from '@/lib/api';
import { Badge, Card, ErrorBox, Loading, btnGhost, btnNavy, btnPrimary, useFetch } from '../ui';
import { asArray } from './Orders';

export const MODE_LABEL: Record<string, string> = { mock: '모의 결제', test: '테스트 결제', live: '실제 결제', groble: '그로블 결제' };
export const MODE_DESC: Record<string, string> = {
  groble: '그로블(Groble)의 결제창으로 이동해서 결제합니다. 결제가 끝나면 서버가 그로블의 webhook으로 결제를 확인한 뒤에 구독을 적용합니다.',
  mock: '결제 서비스의 key가 설정되지 않아서 모의 결제로 동작합니다. 실제 결제 서비스와 통신하지 않으며, 돈이 빠져나가지 않습니다.',
  test: '결제 서비스의 테스트 key로 동작합니다. 결제 창과 승인 절차는 실제와 동일하지만 실제로 돈이 빠져나가지 않습니다.',
  live: '운영 key로 동작하는 실제 결제입니다. 등록한 결제 수단에서 실제로 요금이 결제됩니다.',
};
const GROBLE_WAIT_KEY = 'onorder_groble_wait';
const STATUS_LABEL: Record<string, string> = { pending: '결제 확인 중', active: '이용 중', past_due: '결제 실패(미납)', cancelled: '해지됨', none: '구독 없음' };

export function ModeBanner({ mode }: { mode: string }) {
  const tone = mode === 'live' ? 'border-red-300 bg-red-50 text-red-800' : 'border-yellow-300 bg-yellow-50 text-yellow-900';
  return (
    <div className={`rounded-lg border px-4 py-2 text-sm ${tone}`}>
      <b>현재 결제 mode: {MODE_LABEL[mode] ?? mode}</b> — {MODE_DESC[mode] ?? ''}
    </div>
  );
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const el = document.createElement('script');
    el.src = src;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error('결제 창 script를 불러오지 못했습니다.'));
    document.head.appendChild(el);
  });
}

// 결제 서비스의 카드 등록 창을 연다. 등록이 끝나면 결제 서비스가 successUrl로 authKey와 customerKey를 전달한다.
async function openRegistration(reg: NonNullable<BillingActionResponse['registration']>, email?: string) {
  if (reg.provider !== 'toss') throw new Error(`'${reg.provider}' 결제 서비스의 카드 등록 창은 아직 연결되어 있지 않습니다.`);
  await loadScript('https://js.tosspayments.com/v2/standard');
  const toss = (window as any).TossPayments(reg.clientKey);
  const payment = toss.payment({ customerKey: reg.customerKey });
  const base = `${window.location.origin}/admin/billing`;
  await payment.requestBillingAuth({ method: 'CARD', successUrl: `${base}?billing=success`, failUrl: `${base}?billing=fail`, customerEmail: email });
}

export default function Billing() {
  const email = useAuth((s) => s.user?.email);
  const plans = useFetch<PlansResponse>('/plans');
  const sub = useFetch<any>('/billing/subscription');
  const pays = useFetch<any>('/billing/payments');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [params, setParams] = useSearchParams();
  const confirmed = useRef(false);

  const s: SubscriptionView | null = sub.data ? (sub.data.subscription ?? sub.data) : null;
  const payments = asArray<SubscriptionPayment>(pays.data, 'payments');
  const planList: Plan[] = plans.data?.plans ?? [];
  const mode: string | undefined = s?.paymentMode ?? plans.data?.paymentMode;
  const status: string | undefined = s?.status;
  // 그로블 결제창으로 이동한 뒤, 서버가 webhook으로 결제를 확인하기 전까지의 상태. 이 표시는 화면에서 안내와 재조회에만 사용하고 구독 권한과는 무관하다.
  const [awaiting, setAwaiting] = useState(() => Date.now() - Number(sessionStorage.getItem(GROBLE_WAIT_KEY) ?? 0) < 10 * 60_000);
  const stopAwaiting = () => {
    sessionStorage.removeItem(GROBLE_WAIT_KEY);
    setAwaiting(false);
  };
  const pending = status === 'pending' || (awaiting && status !== 'active');
  const subscribed = status === 'active' || status === 'past_due';
  // 그로블에는 외부에서 구독을 해지하거나 요금제를 변경하는 API가 없으므로, 그로블로 결제한 구독은 그로블에서 직접 관리해야 한다.
  const grobleManaged = subscribed && mode === 'groble' && s?.planId !== 'free';
  const planName = (id: string | null | undefined) => planList.find((p) => p.id === id)?.name ?? id ?? '-';
  const current = planList.find((p) => p.id === s?.planId);

  const refresh = () => {
    sub.reload();
    pays.reload();
  };
  const handle = async (r: BillingActionResponse & { mode?: string; checkoutUrl?: string }) => {
    if (r.mode === 'groble' && r.checkoutUrl) {
      setMsg({ ok: true, text: '그로블 결제창으로 이동합니다.' });
      sessionStorage.setItem(GROBLE_WAIT_KEY, String(Date.now()));
      window.location.href = r.checkoutUrl; // 결제를 마치면 이 화면으로 돌아오며, 구독은 서버가 webhook으로 확인한 뒤에 적용된다
      return;
    }
    refresh();
    if (r.status === 'requires_payment_method' && r.registration) {
      setMsg({ ok: true, text: '결제 수단을 등록하는 창을 엽니다.' });
      await openRegistration(r.registration, email);
      return;
    }
    const text =
      r.message ??
      {
        active: '구독이 적용되었습니다.',
        scheduled: '변경이 예약되었습니다. 다음 결제일부터 적용됩니다.',
        payment_failed: '결제에 실패했습니다.',
        requires_payment_method: '결제 수단을 등록해야 합니다.',
        pending_checkout: '결제창으로 이동할 수 있는 link가 설정되어 있지 않습니다.',
        external_action_required: '그로블로 결제한 구독은 그로블의 구매 내역에서 진행해 주세요.',
      }[r.status];
    setMsg({ ok: r.status !== 'payment_failed', text: r.status === 'requires_payment_method' ? '요금제를 선택했습니다. 아래에서 결제 수단을 등록하면 최초 결제가 진행됩니다.' : text });
  };
  const run = async (path: string, body?: unknown) => {
    setBusy(true);
    try {
      await handle(await api<BillingActionResponse>(path, { method: 'POST', body: body ?? {} }));
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError || e instanceof Error ? e.message : '요청을 처리하지 못했습니다.' });
    } finally {
      setBusy(false);
    }
  };

  // 결제 서비스의 카드 등록 창에서 돌아온 경우: 브라우저의 성공 URL만으로 권한을 부여하지 않고, 서버가 authKey를 검증한 뒤에 구독을 적용한다.
  useEffect(() => {
    const authKey = params.get('authKey');
    const customerKey = params.get('customerKey');
    const result = params.get('billing');
    if (confirmed.current) return;
    if (authKey && customerKey) {
      confirmed.current = true;
      setParams({}, { replace: true });
      run('/billing/confirm', { authKey, customerKey });
    } else if (result === 'fail') {
      confirmed.current = true;
      setMsg({ ok: false, text: `결제 수단 등록에 실패했습니다. ${params.get('message') ?? ''}` });
      setParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 그로블 결제창에서 돌아온 경우: 브라우저가 돌아왔다는 사실만으로 완료로 표시하지 않고, 서버가 결제를 확인할 때까지 구독 상태를 다시 조회한다.
  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => sub.reload(), 3000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && status === 'active') {
      setMsg({ ok: true, text: '결제가 확인되어 구독이 적용되었습니다.' });
      pays.reload();
    }
    if (status === 'active' && awaiting && !busy) stopAwaiting();
    wasPending.current = pending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const choose = (p: Plan) => {
    if (p.monthlyPrice === null) return;
    const active = subscribed;
    const verb = !active ? '구독을 신청' : (p.monthlyPrice ?? 0) > (current?.monthlyPrice ?? 0) ? '업그레이드' : '다운그레이드';
    const modeText = mode ? `\n(${MODE_LABEL[mode]} mode)` : '';
    if (!window.confirm(`${p.name} 플랜(월 ${won(p.monthlyPrice)})으로 ${verb}하시겠습니까?${modeText}`)) return;
    run(active ? '/billing/change-plan' : '/billing/subscribe', { planId: p.id });
  };
  const cancel = () => {
    if (!window.confirm('구독을 해지하시겠습니까? 이미 결제한 기간이 끝날 때까지는 계속 이용할 수 있습니다.')) return;
    run('/billing/cancel');
  };

  return (
    <>
      <h1 className="text-2xl font-extrabold text-navy">구독 및 결제 관리</h1>
      {mode && <ModeBanner mode={mode} />}
      {msg && <div className={`rounded-md p-3 text-sm ${msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</div>}
      {sub.error && <ErrorBox message={sub.error} onRetry={sub.reload} />}
      {!sub.data && sub.loading && <Loading />}
      {pending && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-navy">
          <b>결제를 확인하고 있습니다.</b> 그로블에서 결제 완료 알림이 서버에 도착하면 구독이 자동으로 적용됩니다. 결제를 완료하지 않았다면 아래에서 요금제를 다시 선택해 주세요.
          {awaiting && (
            <button onClick={stopAwaiting} className="ml-2 underline">
              확인 중단
            </button>
          )}
        </div>
      )}
      {s && s.pendingPlanId && !subscribed && !pending && mode !== 'groble' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy bg-blue-50 px-4 py-3 text-sm text-navy">
          <span>
            선택한 요금제: <b>{planName(s.pendingPlanId)}</b>. 결제 수단을 등록하면 최초 결제가 진행되고 구독이 시작됩니다.
          </span>
          <button disabled={busy} onClick={() => run('/billing/method')} className={btnPrimary}>
            {mode === 'mock' ? '모의 카드 등록하고 결제하기' : '결제 수단 등록하고 결제하기'}
          </button>
        </div>
      )}
      {s && (
        <Card title="현재 구독">
          <div className="grid gap-4 text-sm md:grid-cols-4">
            <div>
              <div className="text-gray-500">플랜</div>
              <div className="text-xl font-extrabold text-navy">{planName(s.planId)}</div>
              <Badge tone={status === 'active' ? 'green' : status === 'past_due' ? 'red' : pending ? 'navy' : 'gray'}>{STATUS_LABEL[status ?? ''] ?? status}</Badge>
            </div>
            <div>
              <div className="text-gray-500">월 요금</div>
              <div className="text-xl font-bold">{current ? (current.monthlyPrice === null ? '별도 문의' : won(current.monthlyPrice)) : '-'}</div>
            </div>
            <div>
              <div className="text-gray-500">다음 결제일</div>
              <div className="text-xl font-bold">{s.nextBillingDate ? new Date(s.nextBillingDate).toLocaleDateString('ko-KR') : '-'}</div>
              {s.cancelAtPeriodEnd && <div className="text-xs text-red-600">해지가 예약되어 있어서 다음 결제는 진행되지 않습니다.</div>}
              {s.pendingPlanId && <div className="text-xs text-gray-500">변경 예정 플랜: {planName(s.pendingPlanId)}</div>}
            </div>
            <div>
              <div className="text-gray-500">결제 수단</div>
              <div className="font-semibold">{s.billingMethodLabel ?? (mode === 'groble' ? '그로블에서 관리' : '등록된 결제 수단 없음')}</div>
              {mode !== 'groble' && (
                <button disabled={busy} onClick={() => run('/billing/method')} className={`${btnGhost} mt-2`}>
                  {s.billingMethodLabel ? '결제 수단 변경' : '결제 수단 등록'}
                </button>
              )}
              {mode === 'mock' && (
                <button disabled={busy} onClick={() => run('/billing/method', { mockCard: 'fail' })} className="mt-2 block text-xs text-gray-500 underline">
                  결제가 실패하는 모의 카드 등록 (실패 처리 확인용)
                </button>
              )}
            </div>
          </div>
          {s.lastFailureReason && (
            <div className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
              최근 결제가 실패했습니다: {s.lastFailureReason}. 결제 수단을 변경한 뒤에 다시 시도해 주세요.
            </div>
          )}
          {grobleManaged && (
            <div className="mt-4 rounded-md bg-gray-50 p-3 text-sm text-gray-700">
              그로블로 결제한 구독의 해지와 요금제 변경은 그로블의 구매 내역에서 진행해 주세요.{' '}
              <a href="https://www.groble.im" target="_blank" rel="noreferrer" className="font-semibold text-navy underline">
                그로블 열기
              </a>
            </div>
          )}
          {subscribed && !grobleManaged && s.planId !== 'free' && !s.cancelAtPeriodEnd && (
            <button disabled={busy} onClick={cancel} className="mt-4 text-sm text-red-600 underline">
              구독 해지
            </button>
          )}
        </Card>
      )}

      <Card title="요금제 변경">
        {plans.error && <ErrorBox message={plans.error} onRetry={plans.reload} />}
        <div className="grid gap-4 md:grid-cols-4">
          {planList.map((p) => {
            const isCurrent = s?.planId === p.id && subscribed;
            const up = (p.monthlyPrice ?? Infinity) > (current?.monthlyPrice ?? 0);
            return (
              <div key={p.id} className={`flex flex-col rounded-xl border p-4 ${isCurrent ? 'border-brand-red ring-1 ring-brand-red' : 'border-gray-200'}`}>
                <div className="font-bold text-navy">{p.name}</div>
                <div className="mt-1 text-xl font-extrabold">{p.monthlyPrice === null ? '별도 문의' : `월 ${won(p.monthlyPrice)}`}</div>
                <ul className="mt-3 flex-1 space-y-1 text-xs text-gray-600">
                  {p.features.map((f) => (
                    <li key={f}>· {f}</li>
                  ))}
                </ul>
                {isCurrent ? (
                  <div className="mt-3 text-center text-sm font-semibold text-brand-red">현재 플랜</div>
                ) : p.monthlyPrice === null ? (
                  <a href="/#contact" className={`${btnGhost} mt-3 text-center`}>
                    도입 문의
                  </a>
                ) : grobleManaged ? (
                  <div className="mt-3 text-center text-xs text-gray-500">그로블의 구매 내역에서 변경해 주세요</div>
                ) : (
                  <button disabled={busy || !s} onClick={() => choose(p)} className={`${up ? btnPrimary : btnNavy} mt-3`}>
                    {subscribed ? (up ? '업그레이드' : '다운그레이드') : '구독 신청'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-gray-400">표시된 가격과 AI 사용량 한도는 변경될 수 있는 임시 예시 값입니다.</p>
      </Card>

      <Card title="결제 내역">
        {pays.error && <ErrorBox message={pays.error} onRetry={pays.reload} />}
        {pays.data && payments.length === 0 && <div className="text-sm text-gray-500">결제 내역이 없습니다.</div>}
        {payments.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs text-gray-500">
              <tr>
                <th className="py-2">결제일</th>
                <th>플랜</th>
                <th>금액</th>
                <th>구분</th>
                <th>결과</th>
                <th>영수증</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="py-2">{new Date(p.createdAt).toLocaleString('ko-KR')}</td>
                  <td>{planName(p.planId)}</td>
                  <td>{won(p.amount)}</td>
                  <td>
                    <Badge tone={p.mode === 'live' ? 'red' : 'yellow'}>{MODE_LABEL[p.mode] ?? p.mode}</Badge>
                  </td>
                  <td>{p.status === 'paid' ? <Badge tone="green">결제 완료</Badge> : <Badge tone="red">실패{p.failReason ? `: ${p.failReason}` : ''}</Badge>}</td>
                  <td>
                    {p.receiptUrl ? (
                      <a href={p.receiptUrl} target="_blank" rel="noreferrer" className="text-navy underline">
                        영수증 보기
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400">{p.mode === 'mock' ? '모의 결제는 영수증이 없음' : '-'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
