// 키오스크 화면 위에 표시되는 안내원 layer. 캐릭터의 그리기와 배치는 디자인 component(Guide)가 담당하고,
// 이 layer는 상태 machine을 Guide의 상태로 변환하고, 손가락이 버튼에 닿는 시점을 Action Executor에 전달한다.
import { useCallback, useEffect, useState } from 'react';
import Guide, { type GuideState } from '@/onorder/Guide';
import { usePreferences } from '@/onorder/Preferences';
import { getAssistant } from './controller';
import { attachLiveVoice } from './live/attach';
import { DebugPanel } from './DebugPanel';
import { notifyPressContact } from './domPort';
import { useAssistant } from './state';
import type { CharState } from './types';

const GUIDE_STATE: Record<CharState, GuideState> = {
  IDLE: 'idle', GREETING: 'greeting', LISTENING: 'listening', THINKING: 'thinking', SPEAKING: 'speaking', MOVING: 'point',
  POINTING: 'point', PRESSING: 'press', CONFIRMING: 'confirm', SUCCESS: 'success', ERROR: 'confused',
};

export default function AssistantLayer() {
  const { large, reducedMotion } = usePreferences();
  const mode = useAssistant((s) => s.mode);
  const engine = useAssistant((s) => s.engine);
  const charState = useAssistant((s) => s.charState);
  const actionId = useAssistant((s) => s.actionId);
  const targetSelector = useAssistant((s) => s.targetSelector);
  const bubble = useAssistant((s) => s.bubble);
  const spokenChars = useAssistant((s) => s.spokenChars);
  const speaking = useAssistant((s) => s.speaking);
  const mouthLevel = useAssistant((s) => s.mouthLevel);
  const liveOutput = useAssistant((s) => s.liveOutput);
  const listening = useAssistant((s) => s.listening);

  useEffect(() => getAssistant().start(), []);
  useEffect(() => attachLiveVoice(), []); // GPT-Live 실시간 음성 연결

  const onPress = useCallback(() => notifyPressContact(), []);

  const hasTarget = !!actionId || !!targetSelector;
  let state = GUIDE_STATE[charState];
  if ((state === 'point' || state === 'press') && !hasTarget) state = speaking ? 'speaking' : 'idle';
  if (state === 'idle' && speaking) state = 'speaking';
  if (state === 'idle' && listening) state = 'listening';

  // 대답을 준비하는 동안에는 말풍선에 "생각중.", "생각중..", "생각중..."을 번갈아 표시해서, 기다리는 시간임을 알린다.
  // 이미 생성된 대사가 음성 재생을 기다리고 있을 때(spokenChars가 0)에는 그 대사를 회색으로 보여 준다.
  const thinking = state === 'thinking' && !speaking && mode === 'active' && !(bubble && spokenChars === 0);
  const [dots, setDots] = useState(1);
  useEffect(() => {
    if (!thinking) return;
    setDots(1);
    const timer = setInterval(() => setDots((n) => (n % 3) + 1), 400);
    return () => clearInterval(timer);
  }, [thinking]);

  // 데모 모드에서는 규칙 기반 해석기의 문구임을 말풍선에 표시해서, 실제 AI의 응답으로 오인하지 않도록 한다.
  const text = thinking ? `생각중${'.'.repeat(dots)}` : bubble && mode === 'active' && engine === 'demo' ? `[데모] ${bubble}` : bubble;

  return (
    <>
      <Guide
        visible={mode !== 'off'}
        state={state}
        text={text}
        spoken={thinking || spokenChars == null ? null : spokenChars + (text.length - bubble.length)}
        actionId={actionId ?? undefined}
        target={actionId ? undefined : targetSelector}
        speaking={speaking}
        audio={liveOutput}
        level={speaking && !liveOutput ? mouthLevel : undefined}
        large={large}
        reducedMotion={reducedMotion}
        onPress={onPress}
      />
      {import.meta.env.DEV && <DebugPanel />}
    </>
  );
}
