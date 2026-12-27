import { useEffect, useState } from 'react';
import type { StoreSettings, TerminalPosition } from '@shared/types';
import { api, ApiError } from '@/lib/api';
import { Badge, Card, ErrorBox, Loading, btnNavy, input, useFetch } from '../ui';
import { asArray } from './Orders';

const POSITIONS: [TerminalPosition, string][] = [
  ['bottom-center', '하단 중앙'],
  ['bottom-left', '하단 좌측'],
  ['bottom-right', '하단 우측'],
  ['side-right', '화면 오른쪽 옆'],
  ['side-left', '화면 왼쪽 옆'],
];

type NumKey = { [K in keyof StoreSettings]-?: StoreSettings[K] extends number ? K : never }[keyof StoreSettings];

export default function SettingsPage({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useFetch<any>(`/stores/${storeId}/settings`);
  const kiosks = useFetch<any>(`/stores/${storeId}/kiosks`);
  const [s, setS] = useState<StoreSettings | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [kioskName, setKioskName] = useState('');
  useEffect(() => {
    if (data) setS(data.settings ?? data);
  }, [data]);

  const save = async () => {
    if (!s) return;
    setBusy(true);
    try {
      await api(`/stores/${storeId}/settings`, { method: 'PUT', body: { ...s, terminalDirection: s.terminalDirection ?? null } });
      setMsg({ ok: true, text: '설정을 저장했습니다. 키오스크는 다음에 화면을 불러올 때 이 설정을 적용합니다.' });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : '설정을 저장하지 못했습니다.' });
    } finally {
      setBusy(false);
    }
  };
  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setS((p) => (p ? { ...p, [k]: v } : p));
  const numField = (k: NumKey, labelText: string, opts: { min?: number; max?: number; step?: number; unit?: string } = {}) => (
    <label>
      {labelText}
      <div className="flex items-center gap-2">
        <input type="number" className={input} min={opts.min} max={opts.max} step={opts.step ?? 1} value={s?.[k] ?? 0} onChange={(e) => set(k, Number(e.target.value) as StoreSettings[typeof k])} />
        {opts.unit && <span className="shrink-0 text-gray-500">{opts.unit}</span>}
      </div>
    </label>
  );
  const kioskList = asArray<any>(kiosks.data, 'kiosks');

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-navy">키오스크 설정</h1>
        <button onClick={save} disabled={!s || busy} className={btnNavy}>
          설정 저장
        </button>
      </div>
      {msg && <div className={`rounded-md p-3 text-sm ${msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</div>}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!s && loading && <Loading />}
      {s && (
        <>
          <Card title="매장 및 브랜드">
            <div className="grid gap-3 text-sm md:grid-cols-3">
              <label>
                매장명
                <input className={input} value={s.storeName} onChange={(e) => set('storeName', e.target.value)} />
              </label>
              <label>
                로고 문구
                <input className={input} value={s.logoText} onChange={(e) => set('logoText', e.target.value)} />
              </label>
              <label>
                테마 컬러
                <div className="flex items-center gap-2">
                  <input type="color" value={s.themeColor} onChange={(e) => set('themeColor', e.target.value)} className="h-9 w-12 rounded border" />
                  <input className={input} value={s.themeColor} onChange={(e) => set('themeColor', e.target.value)} />
                </div>
              </label>
            </div>
          </Card>
          <Card title="안내원 및 음성">
            <div className="grid gap-3 text-sm md:grid-cols-3">
              <label>
                안내원 캐릭터 ID
                <input className={input} value={s.characterId} onChange={(e) => set('characterId', e.target.value)} />
              </label>
              <label>
                안내 음성
                <input className={input} value={s.voice} onChange={(e) => set('voice', e.target.value)} />
              </label>
              {numField('voiceSpeed', '음성 속도', { min: 0.5, max: 1.5, step: 0.05, unit: '배' })}
              {numField('aiDailyLimitMinutes', 'AI 사용량 제한 (하루)', { min: 0, unit: '분' })}
              {numField('accessibilityFontScale', '접근성 모드 글자 크기', { min: 1, max: 2, step: 0.05, unit: '배' })}
            </div>
          </Card>
          <Card title="능동적 도움 제안">
            <div className="grid gap-3 text-sm md:grid-cols-3">
              {numField('idleHelpSeconds', '자동 도움 제안 시간 (입력 없음)', { min: 5, unit: '초' })}
              {numField('revisitThreshold', '동일 화면 재방문 기준 (30초 이내)', { min: 2, unit: '회' })}
              {numField('bounceThreshold', '두 화면 왕복 기준', { min: 1, unit: '회' })}
              {numField('repeatTapThreshold', '진행되지 않는 반복 입력 기준 (10초 이내)', { min: 2, unit: '회' })}
              {numField('helpCooldownSeconds', '도움 거절 후 다시 제안하지 않는 시간', { min: 0, unit: '초' })}
            </div>
          </Card>
          <Card title="하드웨어 및 초기화">
            <div className="grid gap-3 text-sm md:grid-cols-3">
              <label>
                카드 단말기 위치
                <select className={input} value={s.terminalPosition} onChange={(e) => set('terminalPosition', e.target.value as TerminalPosition)}>
                  {POSITIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                카드 삽입 방향
                <select className={input} value={s.terminalDirection ?? ''} onChange={(e) => set('terminalDirection', (e.target.value || undefined) as StoreSettings['terminalDirection'])}>
                  <option value="">단말기 위치에 따라 자동</option>
                  <option value="up">위로 ↑</option>
                  <option value="down">아래로 ↓</option>
                  <option value="left">왼쪽으로 ←</option>
                  <option value="right">오른쪽으로 →</option>
                </select>
              </label>
              <label>
                영수증 출력 위치
                <select className={input} value={s.receiptPosition} onChange={(e) => set('receiptPosition', e.target.value as TerminalPosition)}>
                  {POSITIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              {numField('resetSeconds', '주문 완료 후 초기화 시간', { min: 3, unit: '초' })}
            </div>
          </Card>
        </>
      )}
      <Card title="키오스크 등록 및 연결 상태">
        {kiosks.error && <ErrorBox message={kiosks.error} onRetry={kiosks.reload} />}
        {kiosks.data && kioskList.length === 0 && <div className="text-sm text-gray-500">등록된 키오스크가 없습니다.</div>}
        {kioskList.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs text-gray-500">
              <tr>
                <th className="py-2">키오스크</th>
                <th>연결 상태</th>
                <th>마지막 접속</th>
                <th>주소</th>
              </tr>
            </thead>
            <tbody>
              {kioskList.map((k) => {
                const online = k.connected;
                return (
                  <tr key={k.id} className="border-b last:border-0">
                    <td className="py-2 font-semibold">{k.name ?? k.id}</td>
                    <td>{online ? <Badge tone="green">연결됨</Badge> : <Badge>연결 안 됨</Badge>}</td>
                    <td>{k.lastSeenAt ? new Date(k.lastSeenAt).toLocaleString('ko-KR') : '-'}</td>
                    <td>
                      <a className="text-navy underline" href={`/kiosk/${storeId}`} target="_blank" rel="noreferrer">
                        /kiosk/{storeId}
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <form
          className="mt-4 flex flex-wrap items-center gap-2 text-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api(`/stores/${storeId}/kiosks`, { method: 'POST', body: { name: kioskName } });
              setKioskName('');
              setMsg({ ok: true, text: '키오스크를 등록했습니다.' });
              kiosks.reload();
            } catch (err) {
              setMsg({ ok: false, text: err instanceof ApiError ? err.message : '키오스크를 등록하지 못했습니다.' });
            }
          }}
        >
          <input className={`${input} w-56`} placeholder="키오스크 이름 (예: 2번 키오스크)" value={kioskName} onChange={(e) => setKioskName(e.target.value)} />
          <button className={btnNavy}>키오스크 등록</button>
          <span className="text-xs text-gray-400">등록할 수 있는 대수는 요금제에 따라 제한됩니다. 위 주소를 키오스크 기기의 브라우저에서 열면 이 매장의 키오스크로 동작합니다.</span>
        </form>
      </Card>
    </>
  );
}
