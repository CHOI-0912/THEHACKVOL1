// GPT-Live 실시간 음성 client (WebRTC, full duplex).
// 공식 문서의 연결 절차를 따른다: 마이크 track 추가 → offer 생성 전에 data channel('oai-events') 생성 →
// ICE 수집 완료 대기 → 우리 서버(/api/stores/:id/realtime/session)가 SDP를 교환 → session.started 이후에 명령 전송.
// API key는 서버에만 있고, 이 module은 SDP만 주고받는다.
import { DelegationCoordinator, type LiveClientEvent, type ToolCallHandler } from './delegation';

export type LiveState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'closing' | 'closed' | 'error';

export type LiveFailure = 'demo' | 'mic_denied' | 'mic_unavailable' | 'network' | 'server' | 'unsupported' | 'limit';

export interface LiveUsage {
  seconds: number; // 누적 음성 사용 시간(초). 서버가 알려 주는 누적값이다
  estimatedCost: number; // 추정 비용(USD). 음성 시간 요금 + 백엔드 token 요금의 추정치
  backendInputTokens: number;
  backendOutputTokens: number;
  final: boolean; // session.closed에서 확정된 값인지
}

export interface LiveToolDefinition {
  type: 'function';
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  strict: true;
}

export interface LiveVoiceOptions {
  storeId: string;
  tools: LiveToolDefinition[];
  instructions?: string; // 매장별 추가 지침(선택). 기본 지침은 서버가 구성한다
  getContext?: () => string | null; // 연결 및 재연결 시점의 화면 상태 요약
  greet?: boolean;
  onToolCall: ToolCallHandler;
  onUserTranscript?: (text: string, delta: string) => void;
  onAssistantTranscript?: (text: string, delta: string, timing?: { startMs: number; endMs: number }) => void;
  onStateChange?: (state: LiveState, detail?: { failure?: LiveFailure; message?: string; sessionId?: string; model?: string; delegationModel?: string }) => void;
  onUsage?: (usage: LiveUsage) => void;
  onToolStart?: (call: { name: string; args: unknown; callId: string }) => void;
  onToolEnd?: (call: { name: string; args: unknown; callId: string; output: unknown; ms: number; cancelled: boolean }) => void;
  onUserInterrupt?: (text: string) => void; // 도구가 실행되는 도중에 고객이 새로 말했을 때
  onLatency?: (ms: number) => void; // 고객의 발화가 끝난 뒤 안내원의 첫 음성까지 걸린 시간
  onAssistantSpeaking?: (speaking: boolean) => void;
  onOutputStream?: (stream: MediaStream | null) => void;
  onEvent?: (event: unknown) => void; // debug panel용 원본 event
  audioElement?: HTMLAudioElement;
  fetchImpl?: typeof fetch;
  maxReconnects?: number;
}

export interface LiveVoice {
  readonly state: LiveState;
  readonly muted: boolean;
  connect(): Promise<boolean>;
  close(): Promise<void>;
  setMuted(muted: boolean): void;
  setOutputMuted(muted: boolean): void;
  sendContext(summary: string): void; // 화면 상태의 변경 요약을 배경 정보로 주입한다 (session.thinking.append)
  invalidate(reason?: string): void; // 고객의 터치 등으로 진행 중인 도구 호출을 무효화한다
  instruct(text: string): void; // 앱이 정한 문장을 말하게 한다 (session.instructions.append)
  sendText(text: string): void; // 입력창에 입력한 문장을 고객의 발화처럼 백엔드에 전달한다
}

// 요금 단가 (공식 요금표, 2026-12 기준). 추정치를 계산하는 데에만 사용한다.
export const LIVE_ACTIVE_USD_PER_MINUTE = 0.05;
const BACKEND_USD_PER_MTOK: Record<string, { input: number; output: number }> = {
  'gpt-6-luna': { input: 0.1, output: 0.5 },
  'gpt-6-sol': { input: 2, output: 10 },
};
// 단가를 확인하지 못한 모델(예: Terra)은 상위 모델의 단가로 넉넉하게 추정한다
const UNKNOWN_BACKEND_RATE = BACKEND_USD_PER_MTOK['gpt-6-sol'];

const BACKCHANNELS = /^(네|예|응|음|어|아|네네|그래요|좋아요|맞아요|알겠어요|오케이)[\s.!?~,]*$/;
const SEGMENT_GAP_MS = 1500;
const MAX_CONTEXT_CHARS = 1200;

const newId = () => globalThis.crypto?.randomUUID?.() ?? `evt_${Date.now()}_${Math.random().toString(36).slice(2)}`;

export function createLiveVoice(options: LiveVoiceOptions): LiveVoice {
  const doFetch = options.fetchImpl ?? fetch.bind(globalThis);
  const maxReconnects = options.maxReconnects ?? 2;

  let state: LiveState = 'idle';
  let muted = false;
  let peer: RTCPeerConnection | null = null;
  let channel: RTCDataChannel | null = null;
  let mic: MediaStream | null = null;
  let audio: HTMLAudioElement | null = options.audioElement ?? null;
  let output: MediaStream | null = null;
  let coordinator: DelegationCoordinator | null = null;
  let started = false; // session.started를 받았는지
  let finalized = false; // session.closed를 받았는지
  let userClosed = false;
  let reconnects = 0;
  let generation = 0; // 연결 시도마다 증가. 이전 연결의 늦은 callback을 무시하는 데 사용한다
  let delegationFallback = false;
  let delegationModel = '';
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  let disconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let closeResolve: (() => void) | undefined;
  let outbox: LiveClientEvent[] = []; // session.started 이전에 요청된 명령
  let lastContext = '';

  // 사용량
  let seconds = 0;
  let secondsBeforeReconnect = 0;
  let backendIn = 0;
  let backendOut = 0;

  // 자막
  const caption = { user: { text: '', lastEnd: -Infinity }, assistant: { text: '', lastEnd: -Infinity } };
  let userTextDuringTool = '';
  let lastUserDeltaAt = 0;
  let awaitingReply = false;
  let speakingTimer: ReturnType<typeof setTimeout> | undefined;

  const setState = (next: LiveState, detail?: Parameters<NonNullable<LiveVoiceOptions['onStateChange']>>[1]) => {
    state = next;
    options.onStateChange?.(next, detail);
  };

  const emitUsage = (final: boolean) => {
    const rate = BACKEND_USD_PER_MTOK[delegationModel] ?? UNKNOWN_BACKEND_RATE;
    const total = secondsBeforeReconnect + seconds;
    const estimatedCost = (total / 60) * LIVE_ACTIVE_USD_PER_MINUTE + (backendIn / 1e6) * rate.input + (backendOut / 1e6) * rate.output;
    options.onUsage?.({ seconds: total, estimatedCost: Math.round(estimatedCost * 1e5) / 1e5, backendInputTokens: backendIn, backendOutputTokens: backendOut, final });
  };

  const rawSend = (event: LiveClientEvent) => {
    if (channel?.readyState === 'open') channel.send(JSON.stringify(event));
  };

  const send = (event: LiveClientEvent) => {
    if (finalized || userClosed) return;
    if (started && channel?.readyState === 'open') rawSend(event);
    else if (state === 'connecting' || state === 'reconnecting') outbox.push(event);
  };

  const releaseMedia = () => {
    output = null;
    options.onOutputStream?.(null);
    mic?.getTracks().forEach((track) => track.stop());
    mic = null;
    const closing = channel;
    channel = null;
    try {
      closing?.close();
    } catch {
      /* 이미 닫힌 channel */
    }
    try {
      peer?.close();
    } catch {
      /* 이미 닫힌 연결 */
    }
    peer = null;
    if (audio) audio.srcObject = null;
    started = false;
  };

  const teardown = () => {
    clearTimeout(closeTimer);
    clearTimeout(disconnectTimer);
    clearTimeout(speakingTimer);
    coordinator?.dispose();
    coordinator = null;
    outbox = [];
    releaseMedia();
  };

  const fail = (failure: LiveFailure, message: string) => {
    teardown();
    setState('error', { failure, message });
  };

  const handleTranscript = (who: 'user' | 'assistant', event: any) => {
    const delta = typeof event.delta === 'string' ? event.delta : '';
    if (!delta) return;
    const slot = caption[who];
    const start = Number(event.start_ms) || 0;
    // 완료 event가 없으므로, 앞선 조각과의 간격이 길면 새 말풍선으로 구분한다
    if (start - slot.lastEnd > SEGMENT_GAP_MS) slot.text = '';
    slot.text += delta;
    slot.lastEnd = Number(event.end_ms) || start;
    if (who === 'user') {
      lastUserDeltaAt = Date.now();
      awaitingReply = true;
      options.onUserTranscript?.(slot.text, delta);
      if (coordinator?.busy) {
        userTextDuringTool += delta;
        const said = userTextDuringTool.trim();
        // 도구가 실행되는 도중의 새 발화는 정정일 가능성이 높다. 짧은 맞장구는 제외한다.
        if (said.length >= 2 && !BACKCHANNELS.test(said)) {
          coordinator.invalidate();
          options.onUserInterrupt?.(said);
          userTextDuringTool = '';
        }
      } else {
        userTextDuringTool = '';
      }
    } else {
      if (awaitingReply && lastUserDeltaAt) {
        options.onLatency?.(Date.now() - lastUserDeltaAt);
        awaitingReply = false;
      }
      options.onAssistantTranscript?.(slot.text, delta, { startMs: start, endMs: slot.lastEnd });
      options.onAssistantSpeaking?.(true);
      clearTimeout(speakingTimer);
      speakingTimer = setTimeout(() => options.onAssistantSpeaking?.(false), 900);
    }
  };

  const handleMessage = (attempt: number, data: unknown) => {
    if (attempt !== generation) return;
    let event: any;
    try {
      event = JSON.parse(String(data));
    } catch {
      return;
    }
    options.onEvent?.(event);
    switch (event.type) {
      case 'session.started': {
        started = true;
        reconnects = 0;
        setState('connected', { sessionId: event.session?.id, delegationModel });
        const queued = outbox;
        outbox = [];
        queued.forEach(rawSend);
        if (muted) rawSend({ type: 'session.input_audio.mute', event_id: newId() });
        break;
      }
      case 'session.input_transcript.delta':
        handleTranscript('user', event);
        break;
      case 'session.output_transcript.delta':
        handleTranscript('assistant', event);
        break;
      case 'session.usage.updated':
        // 누적값이므로 더하지 않고 최신 값으로 교체한다
        seconds = Number(event.usage?.seconds) || seconds;
        emitUsage(false);
        break;
      case 'response.event':
        coordinator?.handle(event);
        break;
      case 'session.closed':
        finalized = true;
        seconds = Number(event.usage?.seconds) || seconds;
        emitUsage(true);
        teardown();
        setState('closed', { message: String(event.reason ?? '') });
        closeResolve?.();
        closeResolve = undefined;
        break;
      case 'error': {
        const code = event.error?.code;
        if (code === 'responses_validation_failed' && !delegationFallback) {
          // 백엔드 모델 설정이 세션 시작 후에 거부된 경우: 권장 모델로 다시 연결한다
          delegationFallback = true;
          void reconnect('백엔드 모델 설정이 거부되어 기본 모델로 다시 연결합니다.');
        } else if (code === 'invalid_model') {
          fail('server', '음성 모델을 사용할 수 없습니다.');
        }
        break;
      }
    }
  };

  const waitForIce = (connection: RTCPeerConnection) =>
    new Promise<void>((resolve, reject) => {
      if (connection.iceGatheringState === 'complete') return resolve();
      const timeout = setTimeout(() => {
        connection.removeEventListener('icegatheringstatechange', onState);
        // 후보가 하나라도 수집되었으면 그대로 진행한다
        if (connection.localDescription?.sdp.includes('a=candidate')) resolve();
        else reject(new Error('ICE 후보를 수집하지 못했습니다.'));
      }, 10_000);
      function onState() {
        if (connection.iceGatheringState !== 'complete') return;
        clearTimeout(timeout);
        connection.removeEventListener('icegatheringstatechange', onState);
        resolve();
      }
      connection.addEventListener('icegatheringstatechange', onState);
    });

  const open = async (): Promise<boolean> => {
    const attempt = ++generation;
    finalized = false;
    started = false;
    if (typeof RTCPeerConnection === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      fail('unsupported', '이 브라우저는 실시간 음성 대화를 지원하지 않습니다.');
      return false;
    }
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      const name = e instanceof DOMException ? e.name : '';
      const denied = name === 'NotAllowedError' || name === 'SecurityError';
      fail(denied ? 'mic_denied' : 'mic_unavailable', denied ? '마이크 사용이 허용되지 않았습니다. 화면을 직접 눌러서 주문하실 수 있습니다.' : '마이크를 찾지 못했습니다. 화면을 직접 눌러서 주문하실 수 있습니다.');
      return false;
    }
    if (attempt !== generation || userClosed) {
      mic.getTracks().forEach((track) => track.stop());
      mic = null;
      return false;
    }
    try {
      const connection = new RTCPeerConnection();
      peer = connection;
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
      }
      const player = audio;
      connection.addEventListener('track', (event) => {
        if (connection !== peer || userClosed || event.track.kind !== 'audio') return;
        const stream = new MediaStream([event.track]);
        player.srcObject = stream;
        player.play().then(() => {
          if (player.srcObject !== stream || userClosed || event.track.readyState === 'ended') return;
          output = stream;
          options.onOutputStream?.(player.muted ? null : stream);
          event.track.addEventListener('ended', () => {
            if (output !== stream) return;
            output = null;
            options.onOutputStream?.(null);
          }, { once: true });
        }).catch(() => undefined);
      });
      for (const track of mic.getAudioTracks()) {
        track.enabled = !muted;
        connection.addTrack(track, mic);
      }
      connection.addEventListener('connectionstatechange', () => {
        if (attempt !== generation || userClosed || finalized) return;
        clearTimeout(disconnectTimer);
        if (connection.connectionState === 'failed') void reconnect('음성 연결이 끊어졌습니다.');
        // 일시적인 끊김은 잠시 기다린 뒤에도 복구되지 않을 때에만 다시 연결한다
        else if (connection.connectionState === 'disconnected') disconnectTimer = setTimeout(() => attempt === generation && connection.connectionState !== 'connected' && void reconnect('음성 연결이 끊어졌습니다.'), 4000);
      });

      // offer를 만들기 전에 event channel과 listener를 먼저 준비한다
      const events = connection.createDataChannel('oai-events');
      channel = events;
      events.addEventListener('message', ({ data }) => handleMessage(attempt, data));
      events.addEventListener('close', () => {
        if (attempt !== generation || userClosed || finalized) return;
        void reconnect('음성 연결이 끊어졌습니다.');
      });

      coordinator = new DelegationCoordinator({
        send: rawSend,
        onToolCall: options.onToolCall,
        onToolStart: (call) => {
          userTextDuringTool = '';
          options.onToolStart?.(call);
        },
        onToolEnd: options.onToolEnd,
        onBackendUsage: ({ inputTokens, outputTokens }) => {
          backendIn += inputTokens;
          backendOut += outputTokens;
          emitUsage(false);
        },
        newId,
      });

      await connection.setLocalDescription(await connection.createOffer());
      await waitForIce(connection);
      const sdp = connection.localDescription?.sdp;
      if (!sdp) throw new Error('SDP offer를 만들지 못했습니다.');
      if (attempt !== generation || userClosed) return false;

      const context = options.getContext?.()?.slice(0, MAX_CONTEXT_CHARS) || undefined;
      lastContext = context ?? '';
      const response = await doFetch(`/api/stores/${encodeURIComponent(options.storeId)}/realtime/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sdp, tools: options.tools, instructions: options.instructions, context, greet: options.greet !== false && reconnects === 0, delegationFallback }),
      });
      if (attempt !== generation || userClosed) return false;
      if (response.status === 503) {
        const body = await response.json().catch(() => ({}));
        fail(body?.demo ? 'demo' : 'server', body?.demo ? 'API key가 설정되지 않아서 실시간 음성을 사용할 수 없습니다.' : '실시간 음성 서버를 사용할 수 없습니다.');
        return false;
      }
      if (response.status === 429) {
        fail('limit', '오늘의 AI 사용량 한도에 도달했습니다.');
        return false;
      }
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.error ?? `세션 생성 실패 (${response.status})`);
      }
      const result = await response.json();
      delegationModel = String(result.session?.delegationModel ?? '');
      await connection.setRemoteDescription({ type: 'answer', sdp: result.transport.sdp });
      // HTTP 요청이 이미 세션을 시작했으므로 session.start는 보내지 않는다. session.started를 기다린다.
      options.onStateChange?.(state, { sessionId: result.session?.id, model: result.session?.model, delegationModel });
      return true;
    } catch (e) {
      if (attempt !== generation) return false;
      if (reconnects < maxReconnects && !userClosed) {
        void reconnect(e instanceof Error ? e.message : '연결하지 못했습니다.');
        return false;
      }
      fail('network', e instanceof Error ? e.message : '실시간 음성에 연결하지 못했습니다.');
      return false;
    }
  };

  const reconnect = async (message: string) => {
    if (userClosed || state === 'closing' || state === 'closed') return;
    if (reconnects >= maxReconnects) {
      fail('network', '음성 연결을 복구하지 못했습니다. 화면을 직접 눌러서 주문을 계속하실 수 있습니다.');
      return;
    }
    reconnects += 1;
    // 이전 세션의 사용 시간을 보존하고, 이전 세션의 늦은 도구 결과는 모두 버린다
    secondsBeforeReconnect += seconds;
    seconds = 0;
    generation += 1;
    teardown();
    setState('reconnecting', { message });
    await new Promise((resolve) => setTimeout(resolve, 600 * reconnects));
    if (userClosed) return;
    await open();
  };

  return {
    get state() {
      return state;
    },
    get muted() {
      return muted;
    },

    async connect() {
      if (state === 'connecting' || state === 'connected' || state === 'reconnecting') return state === 'connected';
      userClosed = false;
      reconnects = 0;
      seconds = 0;
      secondsBeforeReconnect = 0;
      backendIn = 0;
      backendOut = 0;
      caption.user = { text: '', lastEnd: -Infinity };
      caption.assistant = { text: '', lastEnd: -Infinity };
      setState('connecting');
      return open();
    },

    close() {
      if (state === 'idle' || state === 'closed' || state === 'error') return Promise.resolve();
      userClosed = true;
      // 마이크와 소리는 즉시 끈다. 최종 사용량을 받기 위해 연결은 session.closed까지 유지한다.
      mic?.getTracks().forEach((track) => (track.enabled = false));
      if (audio) audio.muted = true;
      coordinator?.invalidate();
      if (!started || channel?.readyState !== 'open') {
        generation += 1;
        teardown();
        emitUsage(false);
        setState('closed', { message: 'not_started' });
        if (audio) audio.muted = false;
        return Promise.resolve();
      }
      setState('closing');
      return new Promise<void>((resolve) => {
        closeResolve = () => {
          if (audio) audio.muted = false;
          resolve();
        };
        rawSend({ type: 'session.close', event_id: newId() });
        closeTimer = setTimeout(() => {
          // session.closed를 받지 못함: 최종 사용량은 확정되지 않은 값이다
          generation += 1;
          teardown();
          emitUsage(false);
          setState('closed', { message: 'unconfirmed' });
          closeResolve?.();
          closeResolve = undefined;
        }, 8000);
      });
    },

    setMuted(next) {
      muted = next;
      mic?.getAudioTracks().forEach((track) => (track.enabled = !next));
      send({ type: next ? 'session.input_audio.mute' : 'session.input_audio.unmute', event_id: newId() });
    },

    setOutputMuted(next) {
      if (audio) audio.muted = next;
      options.onOutputStream?.(next ? null : output);
    },

    sendContext(summary) {
      const content = summary.trim().slice(0, MAX_CONTEXT_CHARS);
      if (!content || content === lastContext) return; // 변경이 없으면 보내지 않는다
      lastContext = content;
      send({ type: 'session.thinking.append', event_id: newId(), delegation_id: null, content });
    },

    invalidate() {
      coordinator?.invalidate();
    },

    instruct(text) {
      const content = text.trim().slice(0, MAX_CONTEXT_CHARS);
      if (content) send({ type: 'session.instructions.append', event_id: newId(), delegation_id: null, content });
    },

    sendText(text) {
      const content = text.trim();
      if (!content) return;
      send({ type: 'response.item.create', event_id: newId(), item: { type: 'message', role: 'user', content: [{ type: 'input_text', text: content }] } });
      send({ type: 'response.create', event_id: newId() });
    },
  };
}
