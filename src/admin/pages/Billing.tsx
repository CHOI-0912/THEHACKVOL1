import type { SubscriptionPayment } from '../../../server/api-types';
import { won } from '@/lib/api';
import { GROBLE_PASSES, GROBLE_URL } from '@/site/SiteLayout';
import { Badge, Card, ErrorBox, btnPrimary, useFetch } from '../ui';
import { asArray } from './Orders';

export const MODE_LABEL: Record<string, string> = { mock: '모의 결제', test: '테스트 결제', live: '실제 결제', groble: '그로블 결제' };

// 구독의 결제, 해지, 이용권 변경은 모두 그로블(Groble)의 TalKiosk 판매 페이지에서 진행한다. 이 화면은 이용권을 안내하고 그로블로 이동시킨다.
export default function Billing() {
  const pays = useFetch<any>('/billing/payments');
  const payments = asArray<SubscriptionPayment>(pays.data, 'payments');
  return (
    <>
      <h1 className="text-2xl font-extrabold text-navy">구독 및 결제 관리</h1>
      <Card title="TalKiosk 이용권">
        <div className="grid gap-4 md:grid-cols-4">
          {GROBLE_PASSES.map((p) => (
            <div key={p.name} className="flex flex-col rounded-xl border border-gray-200 p-4">
              <div className="font-bold text-navy">{p.name}</div>
              <div className="mt-1 text-xl font-extrabold">{won(p.price)}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a href={GROBLE_URL} target="_blank" rel="noopener noreferrer" className={btnPrimary}>
            그로블에서 결제
          </a>
          <span className="text-sm text-gray-600">이용권의 결제, 해지, 변경은 그로블(Groble)의 TalKiosk 판매 페이지와 구매 내역에서 진행합니다.</span>
        </div>
      </Card>

      <Card title="결제 내역">
        {pays.error && <ErrorBox message={pays.error} onRetry={pays.reload} />}
        {pays.data && payments.length === 0 && <div className="text-sm text-gray-500">결제 내역이 없습니다.</div>}
        {payments.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs text-gray-500">
              <tr>
                <th className="py-2">결제일</th>
                <th>금액</th>
                <th>구분</th>
                <th>결과</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="py-2">{new Date(p.createdAt).toLocaleString('ko-KR')}</td>
                  <td>{won(p.amount)}</td>
                  <td>
                    <Badge tone={p.mode === 'live' ? 'red' : 'yellow'}>{MODE_LABEL[p.mode] ?? p.mode}</Badge>
                  </td>
                  <td>{p.status === 'paid' ? <Badge tone="green">결제 완료</Badge> : <Badge tone="red">실패{p.failReason ? `: ${p.failReason}` : ''}</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
