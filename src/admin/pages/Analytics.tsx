import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AnalyticsResponse, GroupStats, StatSource } from '../../../server/api-types';
import { Card, ErrorBox, Loading, SCREEN_LABEL, Stat, num, pct, sec, useFetch } from '../ui';
import { SourceNote, SourceToggle } from './Dashboard';

const label = (s: string) => SCREEN_LABEL[s] ?? s;
const p100 = (v: number | null) => (v === null ? null : Math.round(v * 1000) / 10);

function CompareChart({ title, unit, touch, ai }: { title: string; unit: string; touch: number | null; ai: number | null }) {
  const data = [{ name: title, 일반: touch, AI: ai }];
  return (
    <div>
      <div className="mb-1 text-sm font-semibold text-gray-700">
        {title} <span className="font-normal text-gray-400">({unit})</span>
      </div>
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" hide />
            <YAxis fontSize={11} />
            <Tooltip />
            <Legend />
            <Bar dataKey="일반" name="일반 터치 주문" fill="#1B2A4A" radius={[4, 4, 0, 0]} />
            <Bar dataKey="AI" name="AI 보조 주문" fill="#DA291C" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function GroupTable({ touch, ai }: { touch: GroupStats; ai: GroupStats }) {
  const rows: [string, (g: GroupStats) => string][] = [
    ['세션 수', (g) => `${num(g.sessions)}건`],
    ['완료한 주문', (g) => `${num(g.completedOrders)}건`],
    ['평균 주문 소요 시간', (g) => sec(g.avgDurationSec)],
    ['중앙값 주문 소요 시간', (g) => sec(g.medianDurationSec)],
    ['평균 터치 횟수', (g) => (g.avgTouches === null ? '-' : `${num(g.avgTouches, 1)}회`)],
    ['주문 완료율', (g) => pct(g.completionRate)],
    ['주문 중도 포기율', (g) => pct(g.abandonRate)],
  ];
  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b text-xs text-gray-500">
        <tr>
          <th className="py-2">지표</th>
          <th>일반 터치 주문</th>
          <th>AI 보조 주문</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, f]) => (
          <tr key={name} className="border-b last:border-0">
            <td className="py-2 text-gray-600">{name}</td>
            <td className="font-semibold">{f(touch)}</td>
            <td className="font-semibold text-brand-red">{f(ai)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Heatmap({ cells }: { cells: AnalyticsResponse['dwellHeatmap'] }) {
  if (cells.length === 0) return <div className="text-sm text-gray-500">아직 수집된 데이터가 없습니다.</div>;
  const screens = [...new Set(cells.map((c) => c.screen))];
  const hours = [...new Set(cells.map((c) => c.hour))].sort((a, b) => a - b);
  const max = Math.max(...cells.map((c) => c.avgSec), 1);
  const get = (s: string, h: number) => cells.find((c) => c.screen === s && c.hour === h)?.avgSec;
  return (
    <div className="overflow-x-auto">
      <table className="text-xs">
        <thead>
          <tr>
            <th className="pr-2 text-left font-medium text-gray-500">화면 \ 시간대</th>
            {hours.map((h) => (
              <th key={h} className="w-10 text-center font-medium text-gray-500">
                {h}시
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {screens.map((s) => (
            <tr key={s}>
              <td className="whitespace-nowrap pr-2 py-0.5 text-gray-700">{label(s)}</td>
              {hours.map((h) => {
                const v = get(s, h);
                return (
                  <td key={h} className="p-0.5">
                    <div
                      title={v === undefined ? '데이터 없음' : `${label(s)} ${h}시: 평균 ${v.toFixed(1)}초`}
                      className="flex h-8 w-10 items-center justify-center rounded text-[10px]"
                      style={{ background: v === undefined ? '#f3f4f6' : `rgba(218,41,28,${0.12 + 0.88 * (v / max)})`, color: v !== undefined && v / max > 0.5 ? '#fff' : '#374151' }}
                    >
                      {v === undefined ? '' : Math.round(v)}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 text-xs text-gray-400">칸의 숫자는 평균 체류 시간(초)이며, 색이 진할수록 오래 머문 화면입니다.</div>
    </div>
  );
}

export default function Analytics({ storeId }: { storeId: string }) {
  const [source, setSource] = useState<StatSource>('all');
  const { data: d, error, loading, reload } = useFetch<AnalyticsResponse>(`/stores/${storeId}/analytics?source=${source}`);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy">AI·접근성 분석</h1>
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
          <SourceNote measured={d.measuredSessionCount} seed={d.seedSessionCount} unit="세션" />
          <p className="text-sm text-gray-500">
            아래 수치는 키오스크에서 수집한 행동 event를 서버가 집계한 결과입니다. 일반 주문과 AI 주문의 차이는 표본이 충분하지 않으면 우연에 의한 것일 수 있으므로, 효과가 검증된 수치로 해석하면 안 됩니다.
          </p>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="AI 도움 제안 횟수" value={`${num(d.helpOffered)}회`} />
            <Stat label="도움 제안 수락률" value={pct(d.helpAcceptRate)} sub={`수락 ${num(d.helpAccepted)}회`} />
            <Stat label="AI 대리 조작 횟수" value={`${num(d.aiActions)}회`} />
            <Stat label="음성 주문 수정 횟수" value={`${num(d.aiInterruptions)}회`} sub="AI 작업 도중에 사용자가 정정한 횟수" />
            <Stat label="가장 많이 정체되는 화면" value={d.mostStuckScreen ? label(d.mostStuckScreen) : '-'} />
            <Stat label="AI 사용 시간 합계" value={`${num(d.aiTotalSeconds / 60, 1)}분`} />
            <Stat label="AI 추정 비용 합계" value={`$${num(d.aiTotalCost, 3)}`} sub="추정치이며 실제 청구 금액과 다를 수 있습니다" />
            <Stat label="AI 사용 세션당 예상 비용" value={d.aiCostPerSession === null ? '-' : `$${num(d.aiCostPerSession, 3)}`} />
          </div>

          <Card title="일반 터치 주문과 AI 보조 주문 비교">
            <div className="grid gap-6 lg:grid-cols-2">
              <GroupTable touch={d.touch} ai={d.ai} />
              <div className="grid grid-cols-2 gap-4">
                <CompareChart title="평균 소요 시간" unit="초" touch={d.touch.avgDurationSec} ai={d.ai.avgDurationSec} />
                <CompareChart title="평균 터치 횟수" unit="회" touch={d.touch.avgTouches} ai={d.ai.avgTouches} />
                <CompareChart title="주문 완료율" unit="%" touch={p100(d.touch.completionRate)} ai={p100(d.ai.completionRate)} />
                <CompareChart title="중도 포기율" unit="%" touch={p100(d.touch.abandonRate)} ai={p100(d.ai.abandonRate)} />
              </div>
            </div>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="시간대별 AI 사용량">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={d.hourlyAi}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="hour" tickFormatter={(h) => `${h}시`} fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip labelFormatter={(h) => `${h}시`} />
                    <Legend />
                    <Bar dataKey="touchSessions" name="일반 세션" stackId="a" fill="#1B2A4A" />
                    <Bar dataKey="aiSessions" name="AI 세션" stackId="a" fill="#DA291C" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="주문 단계별 이탈 퍼널">
              {d.funnel.length === 0 ? (
                <div className="text-sm text-gray-500">아직 수집된 데이터가 없습니다.</div>
              ) : (
                <div className="space-y-2">
                  {d.funnel.map((f, i) => {
                    const first = d.funnel[0].sessions || 1;
                    const prev = i > 0 ? d.funnel[i - 1].sessions : f.sessions;
                    return (
                      <div key={f.step} className="flex items-center gap-3 text-sm">
                        <div className="w-20 shrink-0 text-gray-600">{label(f.step)}</div>
                        <div className="h-7 flex-1 rounded bg-gray-100">
                          <div className="flex h-7 items-center rounded bg-navy px-2 text-xs text-white" style={{ width: `${Math.max(6, (f.sessions / first) * 100)}%` }}>
                            {num(f.sessions)}
                          </div>
                        </div>
                        <div className="w-24 shrink-0 text-right text-xs text-gray-500">{i > 0 && prev > 0 ? `이탈 ${(((prev - f.sessions) / prev) * 100).toFixed(0)}%` : ''}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
            <Card title="단계별 평균 체류 시간">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={d.screenDwell.map((s) => ({ ...s, name: label(s.screen) }))} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" fontSize={12} unit="초" />
                    <YAxis type="category" dataKey="name" width={80} fontSize={12} />
                    <Tooltip formatter={(v) => [`${Number(v).toFixed(1)}초`, '평균 체류']} />
                    <Bar dataKey="avgSec" fill="#FFC72C" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="반복적으로 돌아가는 화면">
              {d.revisitScreens.length === 0 ? (
                <div className="text-sm text-gray-500">아직 수집된 데이터가 없습니다.</div>
              ) : (
                <ul className="space-y-2 text-sm">
                  {d.revisitScreens.map((r) => (
                    <li key={r.screen} className="flex justify-between border-b pb-2 last:border-0">
                      <span>{label(r.screen)}</span>
                      <span className="font-semibold">{num(r.revisits)}회 재방문</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card title="화면별 체류 시간 히트맵">
            <Heatmap cells={d.dwellHeatmap} />
          </Card>

          <Card title="날짜별 주문 완료율 추이">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={d.dailyCompletion.map((x) => ({ ...x, rate: p100(x.completionRate) }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" fontSize={11} tickFormatter={(s) => String(s).slice(5)} />
                  <YAxis domain={[0, 100]} unit="%" fontSize={12} />
                  <Tooltip formatter={(v, _n, p: any) => [`${v}% (세션 ${p?.payload?.sessions ?? '-'}건)`, '완료율']} />
                  <Line type="monotone" dataKey="rate" stroke="#DA291C" strokeWidth={2} dot connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
