// 시연 도구에 표시하는 무입력 시간: "지나간 시간/자동으로 도움을 제안하는 기준 시간" (예: 12.23/15)
import { useEffect, useState } from 'react';
import { useKiosk } from '@/kiosk/store';
import { AssistanceManager } from './assistanceManager';
import { useAssistant } from './state';

export default function IdleMeter() {
  const [, force] = useState(0);
  const screen = useKiosk((s) => s.screen);
  const mode = useAssistant((s) => s.mode);
  useEffect(() => {
    const timer = setInterval(() => force((n) => n + 1), 50);
    return () => clearInterval(timer);
  }, []);
  const m = AssistanceManager.current;
  if (!m) return null;
  const now = Date.now();
  const cooldown = m.cooldownSeconds(now);
  const blocked = screen === 'payment' || screen === 'done';
  const note = blocked ? '이 화면에서는 제안하지 않음' : cooldown > 0 ? `다시 제안하기까지 ${cooldown.toFixed(0)}초 대기` : mode === 'offer' ? '도움 제안 중' : mode === 'active' ? '도움 모드' : '';
  return (
    <p style={{ margin: '12px 0 0', font: '600 15px/1.4 ui-monospace, Consolas, monospace' }}>
      무입력 {(m.idleMs(now) / 1000).toFixed(2)}/{m.thresholdSeconds(screen)}
      <span style={{ display: 'block', fontWeight: 400, fontSize: 12 }}>{m.thresholdSeconds(screen)}초가 지나면 음성 안내모드 안내가 나옵니다</span>
      <span style={{ display: 'block', fontWeight: 400, fontSize: 12 }}>(실제로는 화면 아무 곳이나 클릭 후, {m.thresholdSeconds(screen)}초 후)</span>
      {note && <span style={{ display: 'block', fontWeight: 400, fontSize: 12 }}>{note}</span>}
    </p>
  );
}
