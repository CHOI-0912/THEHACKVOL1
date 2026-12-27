import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DashboardResponse, StatSource } from '../../../server/api-types';
import { won } from '@/lib/api';
import { Badge, Card, ErrorBox, Loading, Stat, num, pct, sec, useFetch } from '../ui';
import { ORDER_STATUS_LABEL } from './Orders';

export function SourceToggle({ value, onChange }: { value: StatSource; onChange: (s: StatSource) => void }) {
  const opts: [StatSource, string][] = [
    ['all', '전체'],
    ['measured', '실제 측정만'],
    ['seed', '예시 데이터만'],
  ];
  return (
    <div className="inline-flex overflow-hidden rounded-lg border border-gray-300 text-sm">
      {opts.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)} className={`px-3 py-1.5 font-medium ${value === v ? 'bg-navy text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function SourceNote({ measured, seed, unit }: { measured: number; seed: number; unit: string }) {
  return (
    <div className="rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-2 text-sm text-yellow-900">
      실제 키오스크에서 측정한 {unit} <b>{num(measured)}건</b>, 예시 데이터 <b>{num(seed)}건</b>이 있습니다. 예시 데이터는 화면 구성을 보여 주기 위한 것이며 실제 매장의 성과가 아닙니다.
    </div>
  );
}

export default function Dashboard({ storeId }: { storeId: string }) {
  const [source, setSource] = useState<StatSource>('all');
  const { data: d, error, loading, reload } = useFetch<DashboardResponse>(`/stores/${storeId}/dashboard?source=${source}`);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy">대시보드</h1>
        <div className="flex items-center gap-2">
          <SourceToggle value={source} onChange={setSource} />
          <button onClick={reload} className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm">
            새로 고침
          </button>
        </div>
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!d && loading && <Loading />}
      {d && (
        <>
          <SourceNote measured={d.measuredOrderCount} seed={d.seedOrderCount} unit="주문" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="오늘의 매출" value={won(d.todaySales)} />
            <Stat label="오늘의 주문 수" value={`${num(d.todayOrders)}건`} />
            <Stat label="평균 주문 금액" value={won(d.avgOrderValue)} />
            <Stat label="평균 주문 소요 시간" value={sec(d.avgDurationSec)} />
            <Stat label="AI 이용률" value={pct(d.aiUsageRate)} sub="AI 안내를 사용한 주문의 비율" />
            <Stat label="AI 개입 횟수" value={`${num(d.aiInterventions)}회`} sub="AI가 버튼을 대신 누른 횟수" />
            <Stat label="주문 완료율" value={pct(d.completionRate)} sub="시작한 세션 중 결제까지 완료한 비율" />
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="시간대별 주문" className="lg:col-span-2">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={d.hourly}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="hour" tickFormatter={(h) => `${h}시`} fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip formatter={(v) => [`${v}건`, '주문']} labelFormatter={(h) => `${h}시`} />
                    <Bar dataKey="orders" fill="#1B2A4A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="인기 메뉴 순위">
              {d.topMenu.length === 0 && <div className="text-sm text-gray-500">아직 주문이 없습니다.</div>}
              <ol className="space-y-2">
                {d.topMenu.slice(0, 8).map((m, i) => (
                  <li key={m.itemId} className="flex items-center justify-between text-sm">
                    <span>
                      <span className={`mr-2 inline-block w-5 text-center font-bold ${i < 3 ? 'text-brand-red' : 'text-gray-400'}`}>{i + 1}</span>
                      {m.name}
                    </span>
                    <span className="text-gray-500">{num(m.quantity)}개</span>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
          <Card title="최근 주문">
            {d.recentOrders.length === 0 ? (
              <div className="text-sm text-gray-500">아직 주문이 없습니다. 키오스크에서 주문을 완료하면 이곳에 표시됩니다.</div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs text-gray-500">
                  <tr>
                    <th className="py-2">주문번호</th>
                    <th>시간</th>
                    <th>메뉴</th>
                    <th>금액</th>
                    <th>소요 시간</th>
                    <th>AI</th>
                    <th>상태</th>
                  </tr>
                </thead>
                <tbody>
                  {d.recentOrders.map((o) => (
                    <tr key={o.id} className="border-b last:border-0">
                      <td className="py-2 font-bold">
                        {o.orderNumber} {o.isDemoSeed && <Badge tone="yellow">예시</Badge>}
                      </td>
                      <td>{new Date(o.createdAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                      <td className="max-w-xs truncate">{o.items.map((i) => `${i.name}${i.isSet ? ' 세트' : ''}×${i.quantity}`).join(', ')}</td>
                      <td>{won(o.totalPrice)}</td>
                      <td>{sec(o.durationSec)}</td>
                      <td>{o.aiUsed ? <Badge tone="navy">AI 사용</Badge> : <Badge>터치</Badge>}</td>
                      <td>{ORDER_STATUS_LABEL[o.status] ?? o.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </>
      )}
    </>
  );
}
