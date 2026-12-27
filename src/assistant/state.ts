// Character Controller의 상태 보관소. 캐릭터의 상태 machine, 조작 대상, 말풍선, debug 기록을 관리한다.
// 캐릭터의 배치와 그리기는 src/onorder/Guide.tsx(디자인 component)가 담당한다.
import { create } from 'zustand';
import type { PlanLog } from './planAgent';
import type { ToolLogEntry } from './tools';
import type { CharState } from './types';

export interface AssistantUi {
  textOnly?: boolean;
  mode: 'off' | 'offer' | 'active';
  engine: 'unknown' | 'ai' | 'demo';
  model: string;
  apiStatus: string;
  charState: CharState;
  actionId: string | null; // 캐릭터가 가리키거나 누르는 버튼
  targetSelector: string | null; // 버튼이 아닌 안내 대상 (예: 카드 투입구)
  pressToken: number;
  bubble: string;
  spokenChars: number | null; // 말풍선에서 이미 음성으로 말한 글자 수. null이면 음성과 동기화하지 않고 전체를 검은 글씨로 표시한다
  speaking: boolean;
  mouthLevel: number;
  liveOutput: MediaStream | null;
  listening: boolean;
  busy: boolean;
  micStatus: string;
  queue: string[];
  userLog: string[];
  aiLog: string[];
  toolLog: ToolLogEntry[];
  planLog: PlanLog[];
  activeSince: number | null;
  lastError: string | null;
  voiceLatencyMs: number | null;
}

const initial: AssistantUi = {
  mode: 'off', engine: 'unknown', model: '', apiStatus: '확인 전', charState: 'IDLE', actionId: null, targetSelector: null, pressToken: 0,
  bubble: '', spokenChars: null, speaking: false, mouthLevel: 0, liveOutput: null, listening: false, busy: false, micStatus: '꺼짐',
  queue: [], userLog: [], aiLog: [], toolLog: [], planLog: [], activeSince: null, lastError: null, voiceLatencyMs: null,
};

export const useAssistant = create<AssistantUi>(() => initial);

export const ui = {
  get: () => useAssistant.getState(),
  set: (patch: Partial<AssistantUi>) => useAssistant.setState(patch),
  push<K extends 'userLog' | 'aiLog' | 'toolLog' | 'planLog'>(key: K, entry: AssistantUi[K][number]) {
    const list = [...(useAssistant.getState()[key] as unknown[]), entry].slice(-15);
    useAssistant.setState({ [key]: list } as Partial<AssistantUi>);
  },
  resetLogs: () => useAssistant.setState({ userLog: [], aiLog: [], toolLog: [], planLog: [], queue: [] }),
};
