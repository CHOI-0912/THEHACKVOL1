// 개발자 debug panel. 개발 환경에서만 render되며, 주소에 ?debug=1을 붙이거나 F2를 누르면 표시된다. 인증 정보는 표시하지 않는다.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useKiosk } from '@/kiosk/store';
import { currentSnapshot } from './domPort';
import { currentVoiceMethod } from './speech';
import { useAssistant } from './state';
import { AssistanceManager } from './assistanceManager';

const box: React.CSSProperties = {
  position: 'fixed', left: 8, top: 8, bottom: 8, width: 360, zIndex: 9999, overflow: 'auto', background: 'rgba(17,24,39,0.94)', color: '#e5e7eb',
  font: '11px/1.45 ui-monospace, Consolas, monospace', padding: 10, borderRadius: 8, whiteSpace: 'pre-wrap', wordBreak: 'break-all',
};

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div><span style={{ color: '#fbbf24' }}>{k}: </span>{v}</div>
);

export function DebugPanel() {
  const [open, setOpen] = useState(() => new URLSearchParams(location.search).has('debug'));
  const a = useAssistant();
  const screen = useKiosk((s) => s.screen);
  const revision = useKiosk((s) => s.revision);
  const [, force] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'F2' && setOpen((v) => !v);
    window.addEventListener('keydown', onKey);
    const timer = setInterval(() => force((n) => n + 1), 1000);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearInterval(timer);
    };
  }, []);

  if (!open) return null;
  const seconds = a.activeSince ? Math.round((Date.now() - a.activeSince) / 1000) : 0;
  const lastPlan = a.planLog[a.planLog.length - 1];
  const lastTool = a.toolLog[a.toolLog.length - 1];
  const snap = currentSnapshot();
  return createPortal(
    <div style={box}>
      <b>온오더 debug (F2로 닫기)</b>
      <Row k="API 연결 상태" v={a.apiStatus} />
      <Row k="조종 방식" v={a.engine === 'ai' ? 'AI 모델의 JSON 버튼 계획 (/assistant/plan)' : a.engine === 'demo' ? '데모 모드: 규칙 기반 해석기 (AI 아님)' : '확인 전'} />
      <Row k="현재 AI 모델" v={a.model || '-'} />
      <Row k="마이크 입력" v={`${a.micStatus}${a.listening ? ' / 발화 감지' : ''}`} />
      <Row k="음성 출력 방식" v={currentVoiceMethod()} />
      <Row k="현재 화면" v={`${screen} (revision ${revision})`} />
      <Row k="마지막 입력 이후" v={`${AssistanceManager.current?.idleSeconds(Date.now()) ?? 0}초 (도움 제안 기준 ${useKiosk.getState().settings?.idleHelpSeconds ?? 15}초)`} />
      <Row k="캐릭터 상태" v={`${a.charState}${a.actionId ? ` → ${a.actionId}` : ''}${a.speaking ? ' / 말하는 중' : ''}`} />
      <Row k="Action Queue" v={a.queue.length ? a.queue.join(', ') : '(비어 있음)'} />
      <Row k="계획 응답 지연" v={lastPlan ? `${lastPlan.ms}ms${lastPlan.discarded ? ' (오래된 응답이라 폐기)' : ''}` : '-'} />
      <Row k="도구 실행 지연" v={lastTool ? `${lastTool.ms}ms (${lastTool.name})` : '-'} />
      <Row k="도움 모드 사용 시간" v={`${seconds}초`} />
      <Row k="추정 API 비용" v="계획 경로의 token 사용량은 서버에서 집계 (client에서는 계산하지 않음)" />
      {a.lastError && <Row k="최근 오류" v={<span style={{ color: '#f87171' }}>{a.lastError}</span>} />}
      <Row k="사용자 발화" v={'\n' + (a.userLog.slice(-5).join('\n') || '-')} />
      <Row k="AI 출력" v={'\n' + (a.aiLog.slice(-5).join('\n') || '-')} />
      <Row k="최근 계획 응답 JSON" v={'\n' + (lastPlan ? JSON.stringify(lastPlan.response ?? { error: lastPlan.error }, null, 1) : '-')} />
      <Row k="최근 Tool Call" v={'\n' + (lastTool ? JSON.stringify({ name: lastTool.name, args: lastTool.args }, null, 1) : '-')} />
      <Row k="Tool Call 결과" v={'\n' + (lastTool ? JSON.stringify(lastTool.result, null, 1) : '-')} />
      <Row k="주문 상태 JSON" v={'\n' + JSON.stringify({ ...snap, visibleItems: snap.visibleItems.length, availableActions: snap.availableActions.length }, null, 1)} />
    </div>,
    document.body,
  );
}
