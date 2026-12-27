import { useState } from 'react';
import type { Order, OrderStatus } from '@shared/types';
import { api, apiBlob, ApiError, won } from '@/lib/api';
import { Badge, Card, ErrorBox, Loading, btnGhost, btnNavy, input, sec, useFetch } from '../ui';

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending_payment: '결제 대기',
  paid: '결제 완료',
  preparing: '준비 중',
  completed: '완료',
  cancelled: '취소',
};
const METHOD_LABEL: Record<string, string> = { card: '신용카드', check: '체크카드', easy: '간편결제', cash: '현금' };
const PAY_LABEL: Record<string, string> = { pending: '대기', approved: '승인', failed: '실패', cancelled: '취소' };
const PAY_TONE: Record<string, 'gray' | 'green' | 'red'> = { pending: 'gray', approved: 'green', failed: 'red', cancelled: 'gray' };

export const asArray = <T,>(d: any, key: string): T[] => (Array.isArray(d) ? d : Array.isArray(d?.[key]) ? d[key] : []);

export default function Orders({ storeId }: { storeId: string }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [ai, setAi] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const qs = new URLSearchParams();
  if (from) qs.set('from', from);
  if (to) qs.set('to', to);
  if (status) qs.set('status', status);
  if (ai) qs.set('ai', ai);
  const query = qs.toString();
  const { data, error, loading, reload } = useFetch<any>(`/stores/${storeId}/orders${query ? `?${query}` : ''}`);
  const orders = asArray<Order>(data, 'orders');

  const changeStatus = async (o: Order, next: OrderStatus) => {
    try {
      await api(`/stores/${storeId}/orders/${o.id}`, { method: 'PATCH', body: { status: next } });
      setMsg(null);
      reload();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : '상태를 변경하지 못했습니다.');
    }
  };
  const downloadCsv = async () => {
    try {
      const blob = await apiBlob(`/stores/${storeId}/orders.csv${query ? `?${query}` : ''}`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orders-${storeId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : 'CSV를 내려받지 못했습니다.');
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy">주문 관리</h1>
        <button onClick={downloadCsv} className={btnNavy}>
          CSV 다운로드
        </button>
      </div>
      <Card>
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label>
            시작일
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={input} />
          </label>
          <label>
            종료일
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={input} />
          </label>
          <label>
            주문 상태
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={input}>
              <option value="">전체</option>
              {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            AI 사용
            <select value={ai} onChange={(e) => setAi(e.target.value)} className={input}>
              <option value="">전체</option>
              <option value="true">AI 사용</option>
              <option value="false">터치만</option>
            </select>
          </label>
          <button
            onClick={() => {
              setFrom('');
              setTo('');
              setStatus('');
              setAi('');
            }}
            className={btnGhost}
          >
            필터 초기화
          </button>
        </div>
      </Card>
      {msg && <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{msg}</div>}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && loading && <Loading />}
      {data && (
        <Card title={`주문 ${orders.length}건`}>
          {orders.length === 0 ? (
            <div className="text-sm text-gray-500">조건에 해당하는 주문이 없습니다.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b text-xs text-gray-500">
                  <tr>
                    <th className="py-2">주문번호</th>
                    <th>주문 시간</th>
                    <th>주문 메뉴</th>
                    <th>총금액</th>
                    <th>결제</th>
                    <th>AI</th>
                    <th>소요 시간</th>
                    <th>주문 상태</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-b align-top last:border-0">
                      <td className="py-2 font-bold">
                        {o.orderNumber} {o.isDemoSeed && <Badge tone="yellow">예시</Badge>}
                      </td>
                      <td className="whitespace-nowrap">{new Date(o.createdAt).toLocaleString('ko-KR')}</td>
                      <td>
                        {o.items.map((i, idx) => (
                          <div key={idx}>
                            {i.name}
                            {i.isSet ? ' 세트' : ''} × {i.quantity}
                            {(i.sideName || i.drinkName || i.optionNames?.length > 0) && (
                              <span className="text-xs text-gray-400"> ({[i.sideName, i.drinkName, ...(i.optionNames ?? [])].filter(Boolean).join(', ')})</span>
                            )}
                          </div>
                        ))}
                      </td>
                      <td className="whitespace-nowrap">{won(o.totalPrice)}</td>
                      <td>
                        <Badge tone={PAY_TONE[o.paymentStatus] ?? 'gray'}>{PAY_LABEL[o.paymentStatus] ?? o.paymentStatus}</Badge>
                        {o.payMethod && <span className="ml-1 text-xs text-gray-500">{METHOD_LABEL[o.payMethod] ?? o.payMethod}</span>}
                      </td>
                      <td>{o.aiUsed ? <Badge tone="navy">AI 사용</Badge> : <Badge>터치</Badge>}</td>
                      <td>{sec(o.durationSec)}</td>
                      <td>
                        <select value={o.status} onChange={(e) => changeStatus(o, e.target.value as OrderStatus)} className="rounded-md border border-gray-300 px-2 py-1">
                          {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
