// 말풍선과 음성 출력을 동기화한다. 여기에서 사용하는 음성은 브라우저의 speechSynthesis이며, GPT-Live의 실시간 음성이 아니다.
import { ui } from './state';
import type { Speaker } from './types';

let clearTimer: ReturnType<typeof setTimeout> | undefined;
let mouthTimer: ReturnType<typeof setInterval> | undefined;
let token = 0;

function endSpeaking(my: number, keepMs = 3500) {
  if (my !== token) return;
  clearInterval(mouthTimer);
  ui.set({ speaking: false, mouthLevel: 0 });
  if (ui.get().charState === 'SPEAKING') ui.set({ charState: 'IDLE' });
  clearTimeout(clearTimer);
  clearTimer = setTimeout(() => {
    if (my === token) ui.set({ bubble: '' });
  }, keepMs);
}

export function stopSpeaking(clearBubble = false) {
  token++;
  clearInterval(mouthTimer);
  clearTimeout(clearTimer);
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  ui.set({ speaking: false, mouthLevel: 0, ...(clearBubble ? { bubble: '' } : {}) });
}

export function speak(text: string, opts: { rate?: number; log?: boolean } = {}) {
  stopSpeaking();
  const my = ++token;
  if (opts.log !== false) ui.push('aiLog', text);
  const idle = ['IDLE', 'LISTENING', 'THINKING', 'GREETING'].includes(ui.get().charState);
  ui.set({ bubble: text, speaking: true, ...(idle && ui.get().charState !== 'GREETING' ? { charState: 'SPEAKING' } : {}) });
  // 입 모양 교체 (speechSynthesis는 음량을 제공하지 않으므로 일정한 간격으로 교체한다)
  const levels = [0.1, 0.6, 0.3, 0.7, 0.15, 0.4];
  let i = 0;
  mouthTimer = setInterval(() => ui.set({ mouthLevel: levels[i++ % levels.length] }), 110);
  const fallback = Math.min(9000, 900 + text.length * 170);
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
    setTimeout(() => endSpeaking(my), fallback);
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR';
  u.rate = opts.rate ?? 1;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('ko'));
  if (voice) u.voice = voice;
  u.onend = () => endSpeaking(my);
  u.onerror = () => setTimeout(() => endSpeaking(my), fallback); // 자동 재생이 차단되어도 말풍선은 유지한다.
  speechSynthesis.speak(u);
  setTimeout(() => endSpeaking(my), fallback + 6000);
}

export const browserSpeaker = (rate: () => number): Speaker => ({ say: (text) => speak(text, { rate: rate() }) });

// 마이크 입력을 브라우저의 SpeechRecognition으로 전사한다. (지원되는 브라우저에서만 동작)
type Recognition = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void; onresult: ((e: any) => void) | null; onend: (() => void) | null; onerror: ((e: any) => void) | null; onspeechstart: (() => void) | null };

export interface MicHandlers {
  onSpeechStart(): void;
  onInterim(text: string): void;
  onFinal(text: string): void;
}

export function createMic(handlers: MicHandlers) {
  const Ctor = typeof window !== 'undefined' ? ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition) : undefined;
  let rec: Recognition | null = null;
  let wanted = false;
  return {
    supported: !!Ctor,
    start() {
      if (!Ctor) {
        ui.set({ micStatus: '이 브라우저는 음성 인식을 지원하지 않음 (텍스트 입력 사용)' });
        return;
      }
      wanted = true;
      rec = new Ctor() as Recognition;
      rec.lang = 'ko-KR';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onspeechstart = () => handlers.onSpeechStart();
      rec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const text = String(e.results[i][0].transcript).trim();
          if (!text) continue;
          if (e.results[i].isFinal) handlers.onFinal(text);
          else handlers.onInterim(text);
        }
      };
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          wanted = false;
          ui.set({ micStatus: '마이크 권한이 거부됨 (터치와 텍스트 입력은 계속 사용 가능)', listening: false });
        } else if (e.error !== 'no-speech' && e.error !== 'aborted') ui.set({ micStatus: `음성 인식 오류: ${e.error}` });
      };
      rec.onend = () => {
        if (!wanted) return;
        try {
          rec?.start(); // 연결이 끊기면 다시 시작한다.
        } catch {
          /* 이미 시작된 경우 */
        }
      };
      try {
        rec.start();
        ui.set({ micStatus: '듣는 중 (브라우저 음성 인식)' });
      } catch {
        ui.set({ micStatus: '마이크를 시작하지 못함' });
      }
    },
    stop() {
      wanted = false;
      try {
        rec?.abort();
      } catch {
        /* 무시 */
      }
      rec = null;
      ui.set({ micStatus: '꺼짐', listening: false });
    },
  };
}
