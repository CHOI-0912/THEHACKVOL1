// 말풍선과 음성 출력을 동기화한다.
import { ui } from './state';
import type { Speaker } from './types';

let clearTimer: ReturnType<typeof setTimeout> | undefined;
let mouthTimer: ReturnType<typeof setInterval> | undefined;
let token = 0;

// 재생 중에 들어온 대사는 이전 대사를 끊지 않고 이어서 재생한다. 명시적인 중단(stopSpeaking)이 있을 때에만 비운다.
let active = false;
let queue: { text: string; rate: number }[] = [];

function endSpeaking(my: number, keepMs = 3500) {
  if (my !== token) return;
  active = false;
  const next = queue.shift();
  if (next) {
    clearInterval(mouthTimer);
    startSpeak(next.text, next.rate);
    return;
  }
  clearInterval(mouthTimer);
  ui.set({ speaking: false, mouthLevel: 0 });
  // 도움 모드에서는 안내원의 말이 끝나는 즉시 '듣는 중' 표시를 띄워서, 지금 말해도 된다는 것을 알린다.
  if (ui.get().mode === 'active' && !ui.get().busy) ui.set({ listening: true, charState: 'LISTENING' });
  else if (ui.get().charState === 'SPEAKING') ui.set({ charState: 'IDLE' });
  clearTimeout(clearTimer);
  clearTimer = setTimeout(() => {
    if (my === token) ui.set({ bubble: '' });
  }, keepMs);
}

// 음성 출력의 우선순위: GPT-Live 실시간 음성(연결되어 있을 때) > OpenAI 음성 합성(/tts) > 브라우저 speechSynthesis
let voiceMethod = '아직 재생한 음성 없음';
export const currentVoiceMethod = () => voiceMethod;

let audio: HTMLAudioElement | null = null;
let audioUrl: string | null = null;
let ttsCtl: AbortController | null = null;
let ttsDisabledUntil = 0;

function stopAudio() {
  ttsCtl?.abort();
  ttsCtl = null;
  if (audio) {
    audio.onended = audio.onerror = null;
    audio.pause();
    audio = null;
  }
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl = null;
}

export function stopSpeaking(clearBubble = false) {
  token++;
  active = false;
  queue = [];
  clearInterval(mouthTimer);
  clearTimeout(clearTimer);
  stopAudio();
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  ui.set({ speaking: false, mouthLevel: 0, ...(clearBubble ? { bubble: '' } : {}) });
}

// 실시간 음성(GPT-Live)이 연결되어 있는 동안에는 speechSynthesis 대신 그 음성으로 말하게 한다. (src/assistant/live/attach.ts에서 설정)
let speechOverride: ((text: string) => void) | null = null;
export function setSpeechOverride(fn: ((text: string) => void) | null) {
  speechOverride = fn;
}

function startMouth() {
  // 입 모양 교체 (재생 음량을 측정하지 않으므로 일정한 간격으로 교체한다)
  const levels = [0.1, 0.6, 0.3, 0.7, 0.15, 0.4];
  let i = 0;
  clearInterval(mouthTimer);
  mouthTimer = setInterval(() => ui.set({ mouthLevel: levels[i++ % levels.length] }), 110);
  const idle = ['IDLE', 'LISTENING', 'THINKING'].includes(ui.get().charState);
  ui.set({ speaking: true, ...(idle ? { charState: 'SPEAKING' } : {}) });
}

function speakWithBrowser(text: string, my: number, rate: number) {
  voiceMethod = '브라우저 speechSynthesis (OpenAI 음성 합성을 사용할 수 없을 때의 대체 수단)';
  startMouth();
  const fallback = Math.min(9000, 900 + text.length * 170);
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
    setTimeout(() => endSpeaking(my), fallback);
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR';
  u.rate = rate;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('ko'));
  if (voice) u.voice = voice;
  u.onend = () => endSpeaking(my);
  u.onerror = () => setTimeout(() => endSpeaking(my), fallback); // 자동 재생이 차단되어도 말풍선은 유지한다.
  speechSynthesis.speak(u);
  setTimeout(() => endSpeaking(my), fallback + 6000);
}

// 서버의 OpenAI 음성 합성으로 재생한다. 재생을 시작하지 못하면 false를 반환한다.
async function speakWithTts(text: string, my: number, rate: number): Promise<boolean> {
  if (Date.now() < ttsDisabledUntil || typeof Audio === 'undefined') return false;
  let storeId = '';
  try {
    storeId = (await import('@/kiosk/store')).useKiosk.getState().storeId;
  } catch {
    return false;
  }
  const ctl = new AbortController();
  ttsCtl = ctl;
  const timeout = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(`/api/stores/${storeId}/tts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }), signal: ctl.signal });
    if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('audio/')) {
      // key가 없으면(503) 이 세션에서는 다시 시도하지 않고, 그 밖의 실패는 잠시 뒤에 다시 시도한다.
      ttsDisabledUntil = Date.now() + (res.status === 503 ? 3_600_000 : 30_000);
      return false;
    }
    const blob = await res.blob();
    if (my !== token) return true; // 그 사이에 중단되었거나 새 발화가 시작됨
    audioUrl = URL.createObjectURL(blob);
    const el = new Audio(audioUrl);
    el.playbackRate = rate;
    audio = el;
    el.onended = () => endSpeaking(my);
    el.onerror = () => endSpeaking(my);
    await el.play();
    if (my !== token) {
      el.pause();
      return true;
    }
    voiceMethod = 'OpenAI 음성 합성 (서버 /tts)';
    startMouth();
    return true;
  } catch {
    if (my !== token) return true;
    if (audio) stopAudio(); // 자동 재생이 차단된 경우 등
    else ttsDisabledUntil = Date.now() + 30_000;
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export function speak(text: string, opts: { rate?: number; log?: boolean } = {}) {
  if (speechOverride) {
    voiceMethod = 'GPT-Live 실시간 음성';
    ui.set({ bubble: text });
    speechOverride(text);
    return;
  }
  if (opts.log !== false) ui.push('aiLog', text);
  const rate = opts.rate ?? 1;
  if (active) {
    if (queue[queue.length - 1]?.text !== text) queue.push({ text, rate });
    queue = queue.slice(-2); // 밀린 대사가 계속 쌓이지 않도록 최근 2개만 유지한다.
    return;
  }
  startSpeak(text, rate);
}

function startSpeak(text: string, rate: number) {
  const my = ++token;
  active = true;
  clearTimeout(clearTimer);
  ui.set({ bubble: text }); // 말풍선은 즉시 표시하고, 입 모양은 음성 재생이 시작될 때 움직인다.
  void speakWithTts(text, my, rate).then((played) => {
    if (!played && my === token) speakWithBrowser(text, my, rate);
  });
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
