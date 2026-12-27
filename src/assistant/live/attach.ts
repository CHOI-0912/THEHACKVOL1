// GPT-Live 음성 연결을 안내원 controller, tool system, 캐릭터 상태에 연결한다.
// 도움 모드가 켜지면 실시간 음성 연결을 시도하고, 연결되면 브라우저 음성 인식(SpeechRecognition)과 speechSynthesis를 대신한다.
// 연결하지 못하면(API key 없음, 마이크 거부, 네트워크 오류) 기존의 경로(브라우저 음성 인식 또는 텍스트 입력 → Terra)가 그대로 동작한다.
import { useKiosk } from '@/kiosk/store';
import { logEvent } from '@/kiosk/events';
import { currentSource } from '@/kiosk/inputSource';
import { getAssistant } from '../controller';
import { setSpeechOverride } from '../speech';
import { ui, useAssistant } from '../state';
import { TOOL_DEFINITIONS } from '../tools';
import { createLiveVoice, type LiveFailure, type LiveUsage, type LiveVoice } from './liveVoice';

const FAILURE_TEXT: Record<LiveFailure, string> = {
  demo: '실시간 음성 사용 불가 (API key 없음)',
  mic_denied: '마이크 권한이 거부됨 (터치 또는 입력창으로 주문 가능)',
  mic_unavailable: '마이크를 찾지 못함 (터치 또는 입력창으로 주문 가능)',
  network: '실시간 음성 연결 실패 (터치 또는 입력창으로 주문 가능)',
  server: '실시간 음성 서버 오류 (터치 또는 입력창으로 주문 가능)',
  unsupported: '이 브라우저는 실시간 음성을 지원하지 않음',
  limit: '오늘의 AI 사용량 한도에 도달함',
};

let disabled = false; // 한 번 사용할 수 없다고 확인되면(API key 없음 등) 이 페이지에서는 다시 시도하지 않는다

export function attachLiveVoice(): () => void {
  const assistant = getAssistant();
  let live: LiveVoice | null = null;
  let models = '';
  let usage: LiveUsage | null = null;
  let userSegmentTimer: ReturnType<typeof setTimeout> | undefined;
  let userSegment = '';
  let assistantSegment = '';
  let liveSpeaking = false;
  // 자막의 진행 표시: 글자는 도착하는 즉시 회색으로 표시하고, 각 조각의 시각 정보(start_ms, end_ms)에 맞추어 검은 글씨로 바꾼다.
  let marks: { chars: number; start: number; end: number }[] = [];
  let anchor: { wall: number; ms: number } | null = null; // 첫 조각이 도착한 시각을 그 조각의 시작 시각으로 간주한다
  let segmentStartedAt = 0;
  let syncTimer: ReturnType<typeof setInterval> | undefined;
  const spokenNow = (total: number): number => {
    if (!anchor) return Math.min(total, Math.round(((Date.now() - segmentStartedAt) / 1000) * 6.5)); // 시각 정보가 없으면 평균 말하기 속도로 근사한다
    const pos = anchor.ms + (Date.now() - anchor.wall);
    let done = 0;
    for (const m of marks) {
      if (pos >= m.end) done = m.chars;
      else {
        if (pos > m.start) done += Math.round((m.chars - done) * ((pos - m.start) / (m.end - m.start)));
        break;
      }
    }
    return Math.min(total, done);
  };
  const stopSync = () => {
    clearInterval(syncTimer);
    syncTimer = undefined;
  };
  const startSync = () => {
    if (syncTimer) return;
    syncTimer = setInterval(() => {
      const total = ui.get().bubble.length;
      const spoken = spokenNow(total);
      if (spoken >= total) {
        stopSync();
        ui.set({ spokenChars: null }); // 다 말했으면 전체를 검은 글씨로 표시한다
      } else if (spoken !== ui.get().spokenChars) ui.set({ spokenChars: spoken });
    }, 80);
  };
  let contextTimer: ReturnType<typeof setTimeout> | undefined;
  let contextCause: 'user' | 'ai' = 'ai';
  let runningTools = 0;

  const status = (text: string) => ui.set({ micStatus: text });
  const usageText = () => (usage ? `, ${usage.seconds}초, 추정 $${usage.estimatedCost.toFixed(4)}` : '');

  const reportUsage = (final: LiveUsage) => {
    const { storeId, sessionId } = useKiosk.getState();
    if (!storeId || final.seconds <= 0) return;
    void fetch(`/api/stores/${storeId}/ai-usage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, seconds: final.seconds, estimatedCost: final.estimatedCost }),
    }).catch(() => undefined);
  };

  const setMouth = (speaking: boolean) => {
    liveSpeaking = speaking;
    if (speaking) {
      // Guide measures the remote playback stream. Without audible output keep the lips closed.
      ui.set({ speaking: true, mouthLevel: 0, ...(['IDLE', 'LISTENING', 'THINKING'].includes(ui.get().charState) && !ui.get().busy ? { charState: 'SPEAKING' as const } : {}) });
    } else {
      if (assistantSegment.trim()) ui.push('aiLog', assistantSegment.trim());
      assistantSegment = '';
      // 안내원의 말이 끝나는 즉시 '듣는 중' 표시를 띄워서, 지금 말해도 된다는 것을 알린다.
      // 예외: 말이 끝난 직후에 버튼 조작이 이어지는 경우에는 '듣는 중'을 표시하지 않도록, 잠시 기다린 뒤에 조작 중이 아닐 때에만 띄운다.
      ui.set({ speaking: false, mouthLevel: 0, ...(ui.get().charState === 'SPEAKING' ? { charState: 'IDLE' as const } : {}) });
      setTimeout(() => {
        const s = ui.get();
        if (live && s.mode === 'active' && !s.busy && !s.speaking && !s.actionId && runningTools === 0 && s.charState === 'IDLE') ui.set({ listening: true, charState: 'LISTENING' });
      }, 700);
    }
  };

  const stop = (reason: 'off' | 'failed') => {
    const closing = live;
    live = null;
    setSpeechOverride(null);
    if (liveSpeaking) setMouth(false);
    stopSync();
    ui.set({ spokenChars: null });
    if (ui.get().liveOutput) ui.set({ liveOutput: null });
    clearTimeout(userSegmentTimer);
    clearTimeout(contextTimer);
    if (closing) void closing.close();
    if (reason === 'off') status('꺼짐');
  };

  const start = () => {
    if (live || disabled || ui.get().textOnly) return;
    const storeId = useKiosk.getState().storeId;
    if (!storeId) return;
    usage = null;
    const voice = createLiveVoice({
      storeId,
      tools: TOOL_DEFINITIONS,
      greet: false, // 인사는 controller가 이미 했으므로 다시 하지 않는다
      getContext: () => assistant.stateDelta('system') ?? `현재 화면: ${useKiosk.getState().screen}`,
      onToolCall: async (name, args, signal) => {
        // controller.runTool은 controller의 중단 신호를 사용한다. 이 호출의 signal이 중단되면 controller에도 중단을 전달한다.
        const onAbort = () => assistant.interrupt('voice');
        signal.addEventListener('abort', onAbort, { once: true });
        try {
          return await assistant.runTool(name, args);
        } finally {
          signal.removeEventListener('abort', onAbort);
        }
      },
      onToolStart: () => {
        runningTools += 1;
        ui.set({ busy: true, listening: false, charState: 'THINKING' });
      },
      onToolEnd: () => {
        runningTools = Math.max(0, runningTools - 1);
        if (!runningTools) ui.set({ busy: false, actionId: null, queue: [], ...(ui.get().speaking ? {} : { charState: 'IDLE' as const }) });
      },
      onUserInterrupt: (text) => logEvent('ai_interrupted', { by: 'voice', text: text.slice(0, 40) }),
      onUserTranscript: (text) => {
        if (text.trim()) void assistant.ensureStarted(); // 시작 화면에서 사용자가 응답하면 주문 시작 버튼을 먼저 누른다
        userSegment = text;
        if (!ui.get().busy) ui.set({ listening: true, charState: 'LISTENING' });
        clearTimeout(userSegmentTimer);
        userSegmentTimer = setTimeout(() => {
          if (userSegment.trim()) ui.push('userLog', userSegment.trim());
          userSegment = '';
          ui.set({ listening: false, ...(ui.get().charState === 'LISTENING' ? { charState: 'THINKING' as const } : {}) });
        }, 1300);
      },
      onAssistantTranscript: (rawText, delta, timing) => {
        if (live !== voice) return;
        // 음성 모델의 자막에 "4,50000원"처럼 숫자가 덧붙어서 표기되는 경우가 있어서, 쉼표 뒤 세 자리 다음에 붙은 숫자를 제거한다.
        const text = rawText.replace(/(\d{1,3}(?:,\d{3})+)\d+(?=\s*원)/g, '$1');
        if (text.length <= delta.length) {
          // 새 말풍선이 시작됨
          marks = [];
          anchor = null;
          segmentStartedAt = Date.now();
        }
        if (timing && timing.endMs > timing.startMs) {
          anchor ??= { wall: Date.now(), ms: timing.startMs };
          marks.push({ chars: text.length, start: timing.startMs, end: timing.endMs });
        }
        assistantSegment = text;
        ui.set({ bubble: text, spokenChars: spokenNow(text.length) });
        startSync();
      },
      onOutputStream: (liveOutput) => {
        if (live === voice) ui.set({ liveOutput });
      },
      onAssistantSpeaking: (speaking) => {
        if (live === voice) setMouth(speaking);
      },
      onLatency: (ms) => ui.set({ voiceLatencyMs: ms }),
      onUsage: (next) => {
        usage = next;
        if (live === voice && voice.state === 'connected') status(`GPT-Live 연결됨 (${models}${usageText()})`);
        if (next.final) reportUsage(next);
      },
      onStateChange: (state, detail) => {
        if (live !== voice) return;
        if (liveSpeaking && (state === 'reconnecting' || state === 'closed' || state === 'error')) setMouth(false);
        if (detail?.model || detail?.delegationModel) models = [detail.model, detail.delegationModel].filter(Boolean).join(' → ') || models;
        if (state === 'connecting') status('GPT-Live 연결 중');
        else if (state === 'connected') {
          // 실시간 음성이 연결되었으므로 브라우저 음성 인식과 speechSynthesis를 대신한다
          assistant.stopBrowserMic();
          // 연결되는 순간에 재생 중이던 인사말은 끊지 않고 끝까지 말하게 둔다. 이후의 대사부터 실시간 음성을 사용한다.
          setSpeechOverride((text) => {
            // 지시를 전달하면 진행 중인 발화가 끊길 수 있으므로, 안내원이 말하는 동안에는 끝날 때까지 기다린다. (최대 8초)
            const started = Date.now();
            const send = () => {
              if (live !== voice) return;
              if (liveSpeaking && Date.now() - started < 8000) return void setTimeout(send, 300);
              voice.instruct(`다음 문장을 고객에게 한 글자도 바꾸지 말고 그대로 읽으세요. 단어를 바꾸거나 요약하거나 다른 말을 덧붙이지 않습니다: "${text}"`);
            };
            send();
          });
          status(`GPT-Live 연결됨 (${models})`);
          ui.set({ apiStatus: '연결됨 (실시간 음성)', lastError: null });
          logEvent('voice_started', { input: 'gpt_live' });
        } else if (state === 'reconnecting') status('GPT-Live 다시 연결 중');
        else if (state === 'closed') {
          setSpeechOverride(null);
          if (live === voice) live = null;
          status(`GPT-Live 종료됨${usageText()}`);
        } else if (state === 'error') {
          setSpeechOverride(null);
          if (live === voice) live = null;
          const failure = detail?.failure ?? 'network';
          if (failure === 'demo' || failure === 'unsupported' || failure === 'mic_denied') disabled = true;
          status(FAILURE_TEXT[failure]);
          if (failure !== 'demo') ui.set({ lastError: detail?.message ?? FAILURE_TEXT[failure] });
          // 음성 연결이 끊겨도 장바구니와 터치 주문은 그대로 유지된다
        }
      },
    });
    live = voice;
    void voice.connect();
  };

  // 도움 모드의 전환에 맞추어 연결하고 종료한다. 도움 제안만으로는 마이크를 켜지 않는다.
  const unsubscribeAssistant = useAssistant.subscribe((s, p) => {
    if (s.mode === p.mode) return;
    if (s.mode === 'active' && s.engine !== 'demo') start();
    else if (s.mode !== 'active') stop('off');
  });
  // 엔진 확인(health)이 도움 모드 전환보다 늦게 끝나는 경우
  const unsubscribeEngine = useAssistant.subscribe((s, p) => {
    if (s.engine !== p.engine && s.engine === 'ai' && s.mode === 'active') start();
    if (s.engine !== p.engine && s.engine === 'demo') stop('failed');
  });
  if (useAssistant.getState().mode === 'active' && useAssistant.getState().engine === 'ai') start();

  // 화면과 장바구니의 변경을 짧은 요약으로 음성 모델에게 알린다. 빠른 연속 변경은 하나로 합친다.
  const unsubscribeKiosk = useKiosk.subscribe((s, p) => {
    if (!live || s.revision === p.revision) return;
    if (currentSource() === 'user') contextCause = 'user';
    clearTimeout(contextTimer);
    contextTimer = setTimeout(() => {
      const summary = assistant.stateDelta(contextCause);
      contextCause = 'ai';
      if (summary) live?.sendContext(summary);
    }, 300);
    if (s.sessionId !== p.sessionId) stop('off'); // 주문 세션이 끝나면 대화와 마이크 연결을 정리한다
  });

  // 고객이 화면을 직접 터치하면 대기 중인 도구 호출까지 무효화해서, 고객의 입력을 우선한다.
  const onClick = (event: MouseEvent) => {
    if (!live || !event.isTrusted || !(event.target instanceof Element) || !event.target.closest('#kiosk-root')) return;
    if (ui.get().busy) live.invalidate('user_touch');
  };
  document.addEventListener('click', onClick, true);

  return () => {
    unsubscribeAssistant();
    unsubscribeEngine();
    unsubscribeKiosk();
    document.removeEventListener('click', onClick, true);
    stop('off');
  };
}

// debug panel과 음소거 버튼에서 사용할 수 있도록 현재 연결 여부만 노출한다.
export function isLiveVoiceDisabled(): boolean {
  return disabled;
}
