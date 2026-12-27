// 말풍선과 음성 출력을 동기화한다.
import { ui } from './state';
import type { Speaker } from './types';

let clearTimer: ReturnType<typeof setTimeout> | undefined;
let mouthTimer: ReturnType<typeof setInterval> | undefined;
let token = 0;

// 재생 중에 들어온 대사는 이전 대사를 끊지 않고 이어서 재생한다. 명시적인 중단(stopSpeaking)이 있을 때에만 비운다.
let active = false;
let queue: { text: string; rate: number }[] = [];

// 말풍선의 글자는 처음에 전부 회색으로 표시하고, 음성이 진행된 만큼만 검은 글씨로 바꾼다.
let progressTimer: ReturnType<typeof setInterval> | undefined;
// 재생 비율을 글자 위치로 바꾼다. 글자마다 읽는 시간이 다르므로 가중치를 둔다: 문장 부호는 쉬는 시간이 길고, 숫자는 여러 음절로 읽힌다.
const charWeight = (c: string) => (/[.?!]/.test(c) ? 5 : /[,:]/.test(c) ? 2.5 : /\d/.test(c) ? 2 : /\s/.test(c) ? 0.4 : 1);
function charsAt(text: string, ratio: number): number {
  let total = 0;
  for (const c of text) total += charWeight(c);
  let acc = 0;
  const target = ratio * total;
  for (let i = 0; i < text.length; i++) {
    acc += charWeight(text[i]);
    if (acc > target) return i;
  }
  return text.length;
}

function trackProgress(my: number, text: string, ratio: () => number) {
  clearInterval(progressTimer);
  progressTimer = setInterval(() => {
    if (my !== token) return clearInterval(progressTimer);
    const chars = charsAt(text, Math.min(1, Math.max(0, ratio())));
    if (chars !== ui.get().spokenChars) ui.set({ spokenChars: chars });
  }, 60);
}
// 글자 수에 비례한 예상 재생 시간 (한국어 기준 1초에 약 6.5자)
const estimateMs = (text: string, rate: number) => Math.max(600, (text.length / 6.5) * 1000) / (rate || 1);

function endSpeaking(my: number, keepMs = 3500) {
  if (my !== token) return;
  active = false;
  clearInterval(progressTimer);
  ui.set({ spokenChars: null }); // 말이 끝나면 전체를 검은 글씨로 표시한다
  const next = queue.shift();
  if (next) {
    clearInterval(mouthTimer);
    startSpeak(next.text, next.rate);
    return;
  }
  clearInterval(mouthTimer);
  ui.set({ speaking: false, mouthLevel: 0 });
  // 도움 모드에서는 안내원의 말이 끝나는 즉시 '듣는 중' 표시를 띄워서, 지금 말해도 된다는 것을 알린다.
  // 예외: 말이 끝난 직후에 버튼 조작이 이어지는 경우에는 표시하지 않도록, 잠시 기다린 뒤에 조작 중이 아닐 때에만 띄운다.
  if (ui.get().charState === 'SPEAKING') ui.set({ charState: 'IDLE' });
  setTimeout(() => {
    const s = ui.get();
    if (s.mode === 'active' && !s.busy && !s.speaking && !s.actionId && (s.charState === 'IDLE' || s.charState === 'SPEAKING')) ui.set({ listening: true, charState: 'LISTENING' });
  }, 700);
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
  clearInterval(progressTimer);
  clearTimeout(clearTimer);
  stopAudio();
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  ui.set({ speaking: false, mouthLevel: 0, spokenChars: null, ...(clearBubble ? { bubble: '' } : {}) });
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
    ui.set({ spokenChars: null }); // 음성이 없으면 전체를 검은 글씨로 표시한다
    setTimeout(() => endSpeaking(my), fallback);
    return;
  }
  // 단어 경계 event(charIndex)가 발생하면 그 값을 사용하고, 발생하지 않는 환경에서는 예상 시간에 비례해서 진행시킨다.
  const began = Date.now();
  const total = estimateMs(text, rate);
  let boundary = -1;
  trackProgress(my, text, () => (boundary >= 0 ? boundary / text.length : (Date.now() - began) / total));
  const u = new SpeechSynthesisUtterance(text);
  u.onboundary = (e) => {
    if (typeof e.charIndex === 'number') boundary = Math.min(text.length, e.charIndex + (e.charLength || 1));
  };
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
    // mp3는 audio 요소가 알려 주는 길이가 부정확할 수 있으므로, 직접 decode해서 정확한 재생 시간을 구한다.
    let exactSeconds = 0;
    try {
      const Ctx = window.AudioContext ?? (window as any).webkitAudioContext;
      const ctx = new Ctx();
      exactSeconds = (await ctx.decodeAudioData(await blob.arrayBuffer())).duration;
      void ctx.close();
    } catch {
      /* 실패하면 audio 요소의 길이를 사용한다 */
    }
    if (my !== token) return true;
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
    // 재생 위치의 비율만큼 검은 글씨로 바꾼다. 길이를 알 수 없으면 예상 시간을 사용한다.
    const began = Date.now();
    const total = estimateMs(text, rate);
    trackProgress(my, text, () => {
      const duration = exactSeconds || (Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0);
      return duration ? el.currentTime / duration : (Date.now() - began) / total;
    });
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

// exact: 실시간 음성에 맡기지 않고 음성 합성으로 재생해서, 말풍선의 문장과 음성이 반드시 일치하게 한다.
export function speak(text: string, opts: { rate?: number; log?: boolean; exact?: boolean } = {}) {
  if (speechOverride && !opts.exact) {
    voiceMethod = 'GPT-Live 실시간 음성';
    ui.set({ bubble: text, spokenChars: 0 }); // 실시간 음성이 말하기 시작하면 attach.ts가 자막과 진행 위치를 갱신한다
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
  ui.set({ bubble: text, spokenChars: 0 }); // 글자는 즉시 회색으로 표시하고, 음성이 진행되는 만큼 검은 글씨로 바꾼다.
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
      if (rec) {
        // 이미 켜져 있던 음성 인식이 있으면 정리해서, 같은 말이 두 번 인식되지 않게 한다.
        rec.onend = null;
        try {
          rec.abort();
        } catch {
          /* 무시 */
        }
      }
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
