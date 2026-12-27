// 각 module(Voice 입력, Order Controller, Action Executor, Character Controller, Context Manager, Assistance Manager)을 연결한다.
import { useKiosk } from '@/kiosk/store';
import { currentSource } from '@/kiosk/inputSource';
import { logEvent } from '@/kiosk/events';
import type { Screen } from '@shared/types';
import { AssistanceManager, DEFAULT_ASSISTANCE } from './assistanceManager';
import { ContextManager } from './contextManager';
import { terminalInstruction } from '@/onorder/Terminal';
import { DemoAgent } from './demoAgent';
import { createDomPort, currentSnapshot, currentView } from './domPort';
import { norm } from './menuSearch';
import { DemoModeError, PlanAgent, type PlanRequest, type PlanResponse } from './planAgent';
import { browserSpeaker, createMic, speak, stopSpeaking } from './speech';
import { ui } from './state';
import { ToolRuntime, type ToolResult } from './tools';

export const OFFER_TEXT = '안녕하세요. 주문을 도와드릴게요. 도움 버튼을 누르세요.';
const GREETING_TEXT = '안녕하세요. 주문을 도와드릴게요. 드시고 싶은 메뉴와 알레르기 여부를 함께 말씀해 주세요.';
const HESITATION_PROMPT = '(고객이 이 화면에서 한동안 망설이고 있습니다. 현재 화면에 맞는 구체적인 질문을 짧게 한 문장으로 해 주세요. 버튼은 누르지 마세요.)';

async function fetchPlan(req: PlanRequest, signal: AbortSignal): Promise<PlanResponse> {
  const storeId = useKiosk.getState().storeId;
  const res = await fetch(`/api/stores/${storeId}/assistant/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });
  if (res.status === 503) {
    const body = await res.json().catch(() => ({}));
    if (body?.demo) throw new DemoModeError();
  }
  if (!res.ok) throw new Error(`AI 서버 오류 (${res.status})`);
  return (await res.json()) as PlanResponse;
}

function createController() {
  const port = createDomPort();
  const ctx = new ContextManager();
  const tools = new ToolRuntime(port, ctx);
  const speaker = browserSpeaker(() => useKiosk.getState().settings?.voiceSpeed ?? 1);
  const demo = new DemoAgent(port, tools, ctx, speaker);
  const plan = new PlanAgent(port, speaker, fetchPlan);
  const assistance = new AssistanceManager(() => ({ ...DEFAULT_ASSISTANCE, ...(useKiosk.getState().settings ?? {}) }));
  let externalCtl = new AbortController(); // 외부 음성 module(GPT-Live)이 실행하는 tool 호출용
  let offerTimer: ReturnType<typeof setTimeout> | undefined;
  let promptedScreen: Screen | null = null;
  let skipGreeting = false;

  const setBusy = (busy: boolean) => {
    ui.set(busy ? { busy, listening: false, charState: 'THINKING' } : { busy, actionId: null, queue: [], ...(ui.get().speaking ? {} : { charState: 'IDLE' }) });
  };
  demo.onBusy = setBusy;
  plan.onBusy = setBusy;
  plan.onPlan = (log) => {
    ui.push('planLog', log);
    if (log.response?.model) ui.set({ model: log.response.model, engine: 'ai', apiStatus: '연결됨' });
    if (log.error) ui.set({ lastError: log.error });
  };
  tools.onLog = (entry) => ui.push('toolLog', entry);
  tools.onCancelRequested = () => {
    plan.interrupt();
  };

  function interruptAll(): boolean {
    const a = demo.interrupt();
    const b = plan.interrupt();
    externalCtl.abort();
    externalCtl = new AbortController();
    return a || b;
  }

  async function checkEngine() {
    try {
      const res = await fetch('/api/health');
      const health = await res.json();
      const live = health.ai === 'live';
      ui.set({ engine: live ? 'ai' : 'demo', model: live ? String(health.planModel ?? health.aiModel ?? '') : '', apiStatus: live ? '연결됨' : 'API key 없음 (데모 모드)' });
    } catch {
      ui.set({ engine: 'demo', apiStatus: '서버에 연결할 수 없음 (데모 모드)' });
    }
  }

  // 안내원이 방금 말한 문장과 두 글자 단위로 절반 이상 겹치면, 스피커 소리가 마이크로 들어온 것으로 본다.
  function isEcho(text: string, threshold = 0.5): boolean {
    const heard = norm(text);
    const said = norm(ui.get().bubble) + norm(ui.get().aiLog[ui.get().aiLog.length - 1] ?? '') + norm(OFFER_TEXT) + norm(GREETING_TEXT);
    if (heard.length < 2) return true;
    let hit = 0;
    for (let i = 0; i < heard.length - 1; i++) if (said.includes(heard.slice(i, i + 2))) hit++;
    return hit / (heard.length - 1) >= threshold;
  }

  // 시작 화면에서 사용자가 응답하면, 안내원이 주문 시작 버튼을 먼저 누른다.
  let starting: Promise<unknown> | null = null;
  async function ensureStarted() {
    assistance.onInput(true, Date.now()); // 음성 입력도 입력으로 간주해서 무입력 시간을 초기화한다.
    if (useKiosk.getState().screen !== 'start') return;
    starting ??= port.press('start-order', new AbortController().signal).catch(() => undefined).finally(() => {
      starting = null;
      // 주문 시작하기를 누른 뒤에는 버튼 자리에 머무르지 않고 원래의 대기 위치로 돌아가서 주문을 받는다.
      if (ui.get().actionId === 'start-order') ui.set({ actionId: null, targetSelector: null });
    });
    await starting;
  }

  async function submit(text: string, opts: { silent?: boolean } = {}) {
    const utterance = text.trim();
    if (!utterance) return;
    if (!opts.silent) ui.push('userLog', utterance);
    stopSpeaking();
    if (interruptAll()) logEvent('ai_interrupted', { by: 'utterance' });
    if (!useKiosk.getState().helpMode) {
      skipGreeting = true;
      useKiosk.getState().setHelpMode(true);
    }
    ui.set({ charState: 'THINKING', listening: false, lastError: null });
    try {
      await ensureStarted();
      if (ui.get().engine === 'demo') await demo.handle(utterance);
      else {
        try {
          await plan.handle(utterance);
        } catch (e) {
          if (!(e instanceof DemoModeError)) throw e;
          ui.set({ engine: 'demo', model: '', apiStatus: 'API key 없음 (데모 모드)' });
          await demo.handle(utterance);
        }
      }
    } catch (e) {
      // AI 연결이 끊겨도 장바구니와 터치 주문은 그대로 유지된다.
      ui.set({ lastError: e instanceof Error ? e.message : String(e), apiStatus: '연결 실패', charState: 'ERROR', busy: false, actionId: null });
      speak('죄송해요, 연결에 문제가 생겼어요. 화면을 직접 눌러 주문하실 수 있어요.');
    }
  }

  const mic = createMic({
    onSpeechStart() {
      assistance.onInput(true, Date.now());
      if (!ui.get().speaking) ui.set({ listening: true, charState: 'LISTENING' });
    },
    onInterim(text) {
      if (ui.get().mode === 'offer') return; // 도움을 제안하는 동안에는 최종 인식 결과만 사용한다.
      // 안내원 자신의 음성이 마이크로 들어온 것이면 무시한다. 음성 인식 결과는 원문과 조금씩 다르므로 비슷한 정도로 판단한다.
      if (ui.get().speaking && isEcho(text)) return;
      if (ui.get().speaking || ui.get().busy) {
        stopSpeaking(); // 사용자 끼어들기: 발화와 대기 중인 조작을 즉시 중단한다.
        if (interruptAll()) logEvent('ai_interrupted', { by: 'voice' });
      }
      ui.set({ listening: true, charState: 'LISTENING' });
    },
    onFinal(text) {
      const last = ui.get().aiLog[ui.get().aiLog.length - 1] ?? '';
      if (norm(last).includes(norm(text)) || norm(ui.get().bubble).includes(norm(text))) return;
      if (ui.get().speaking && isEcho(text)) return;
      if (isEcho(text, 0.7)) return; // 말이 끝난 뒤에 늦게 도착한 안내원 자신의 음성도 무시한다.
      if (ui.get().mode === 'offer') {
        // 도움 제안에 대한 대답: 거절하면 제안을 닫고, 그 밖의 말은 도움을 요청한 것으로 보고 도움 모드를 시작한다.
        if (ui.get().speaking) return; // 제안 문구를 말하는 동안 들어온 소리는 안내원 자신의 음성일 가능성이 높다.
        const heard = norm(text);
        // 도움을 요청하거나 주문하는 말일 때에만 받아들이고, 그 밖의 소리(주변 대화, 안내원의 음성)는 무시한다.
        if (!/아니|괜찮|됐|필요없|안해|싫|^(어|네|예|응|그래|좋아)|도와|도움|부탁|주문|주세요|줘|먹|버거|치킨|세트|콜라|메뉴|추천/.test(heard)) return;
        if (/아니|괜찮|됐|필요없|안해|싫/.test(heard)) return dismissOffer();
        clearTimeout(offerTimer);
        mic.stop(); // 도움 모드가 시작되면서 음성 인식을 다시 켠다.
        logEvent('help_accepted', { by: 'voice' });
        const justAccept = /^(어|네|예|응|그래|좋아|도와|도움|부탁)/.test(heard) && heard.length <= 12;
        useKiosk.getState().setHelpMode(true);
        if (!justAccept) void submit(text); // "불고기버거 주세요"처럼 바로 주문을 말한 경우
        return;
      }
      void submit(text);
    },
  });

  function activate() {
    clearTimeout(offerTimer);
    promptedScreen = null;
    const textOnly = skipGreeting;
    ui.set({ mode: 'active', textOnly, activeSince: Date.now(), charState: 'GREETING', actionId: null, targetSelector: null });
    logEvent('voice_started', { input: !textOnly && mic.supported ? 'browser_speech_recognition' : 'text' });
    void checkEngine();
    if (!skipGreeting) speak(GREETING_TEXT, { exact: true });
    skipGreeting = false;
    setTimeout(() => {
      if (ui.get().charState === 'GREETING') ui.set({ charState: ui.get().speaking ? 'SPEAKING' : 'IDLE' });
    }, 1500);
    if (!textOnly) mic.start();
    guideScreen(useKiosk.getState().screen);
  }

  function deactivate() {
    interruptAll();
    mic.stop();
    stopSpeaking(true);
    const since = ui.get().activeSince;
    if (since) logEvent('voice_ended', { seconds: Math.round((Date.now() - since) / 1000) });
    ui.set({ mode: 'off', activeSince: null, charState: 'IDLE', actionId: null, targetSelector: null, busy: false, listening: false });
    assistance.quiet(Date.now());
  }

  function offer(reason: string) {
    logEvent('idle_detected', { reason });
    logEvent('help_offered', { reason });
    assistance.quiet(Date.now());
    ui.set({ mode: 'offer', charState: 'POINTING', actionId: 'help-button', targetSelector: null });
    speak(OFFER_TEXT, { log: false }); // 미리 준비한 안내 문구
    // 도움을 제안한 직후부터 음성 인식을 켜서, 버튼을 누르지 않고 "도와줘"라고 말해도 도움 모드가 시작되게 한다.
    mic.start();
    clearTimeout(offerTimer); // 제안은 시간이 지나도 사라지지 않고, 손님이 대답하거나 화면을 직접 누를 때까지 유지한다.
  }

  function dismissOffer() {
    if (ui.get().mode !== 'offer') return;
    clearTimeout(offerTimer);
    mic.stop();
    stopSpeaking(true);
    ui.set({ mode: 'off', actionId: null, charState: 'IDLE' });
    assistance.quiet(Date.now());
  }

  // 화면별 안내 (도움 모드에서만)
  function guideScreen(screen: Screen) {
    if (ui.get().mode !== 'active') return;
    if (screen === 'confirm') {
      setTimeout(() => {
        if (useKiosk.getState().screen !== 'confirm' || ui.get().mode !== 'active') return;
        if (ui.get().busy) return; // 안내원이 조작을 진행하는 도중에는 모델의 대답과 겹치지 않도록 고정 대사를 말하지 않는다.
        ui.set({ charState: 'CONFIRMING' });
        speak(useKiosk.getState().diningChosen ? '주문하신 내용이 맞으세요?' : '포장하시나요, 매장에서 드시나요?');
      }, 350);
    } else if (screen === 'payMethod') {
      if (ui.get().busy) return; // 안내원이 조작을 진행하는 도중에는 결제 수단을 다시 묻지 않는다.
      ui.set({ charState: 'IDLE', actionId: null, targetSelector: null });
      speak('어떤 방법으로 결제하시겠어요?');
    } else if (screen === 'payment') {
      const { settings, payMethod, paymentStatus } = useKiosk.getState();
      if (payMethod === 'easy') {
        ui.set({ charState: 'IDLE', actionId: null, targetSelector: null });
        speak('휴대폰에서 간편결제를 준비해 주세요.');
        return;
      }
      ui.set({ charState: 'POINTING', actionId: null, targetSelector: '[data-terminal-slot]' });
      speak(terminalInstruction(settings.terminalPosition, paymentStatus, settings.terminalDirection));
    } else if (screen === 'done') {
      setTimeout(() => {
        if (useKiosk.getState().screen !== 'done' || ui.get().mode !== 'active') return;
        const n = useKiosk.getState().orderNumber;
        ui.set({ charState: 'SUCCESS', actionId: null, targetSelector: null });
        const cash = useKiosk.getState().payMethod === 'cash';
        speak((n ? `주문이 접수되었습니다. 주문번호는 ${n}번입니다.` : '주문이 접수되었습니다.') + (cash ? ' 카운터에서 현금으로 결제해 주세요.' : ''));
      }, 300);
    } else if (ui.get().targetSelector) ui.set({ targetSelector: null });
  }

  function hesitationPrompt(screen: Screen) {
    if (ui.get().engine !== 'demo') {
      void submit(HESITATION_PROMPT, { silent: true });
      return;
    }
    const names = currentSnapshot().visibleItems.filter((i) => !i.soldOut).slice(0, 2).map((i) => i.name);
    if (screen === 'drink' && names.length === 2) speak(`음료를 고르고 계시네요. ${names[0]}와 ${names[1]} 중 어떤 게 좋으세요?`);
    else if (screen === 'side' && names.length === 2) speak(`사이드를 고르고 계시네요. ${names[0]}와 ${names[1]} 중 어떤 게 좋으세요?`);
    else if (screen === 'set') speak('세트와 단품 중 어떤 걸로 하시겠어요?');
    else if (screen === 'menu') speak('소고기 버거가 좋으세요, 치킨 버거가 좋으세요?');
    else if (screen === 'start') speak('주문 시작하기 버튼을 누르시거나, 드시고 싶은 메뉴를 말씀해 주세요.');
    else if (screen === 'confirm') speak('포장하시나요, 매장에서 드시나요?');
    else if (screen === 'payMethod') speak('카드, 간편결제, 현금 중에서 어떤 방법으로 결제하시겠어요?');
  }

  function start(): () => void {
    const now = Date.now();
    assistance.reset(now);
    assistance.onScreen(useKiosk.getState().screen, now);
    if (useKiosk.getState().helpMode) activate();

    const unsubscribe = useKiosk.subscribe((s, p) => {
      ctx.observe(currentView());
      if (s.screen !== p.screen) {
        assistance.onScreen(s.screen, Date.now());
        promptedScreen = null;
        if (currentSource() === 'user' && ui.get().mode === 'active') {
          stopSpeaking(true);
          ui.set({ charState: 'IDLE', actionId: null, targetSelector: null });
        }
        guideScreen(s.screen);
      }
      if (s.helpMode !== p.helpMode) {
        if (s.helpMode) activate();
        else deactivate();
      }
      if (s.sessionId !== p.sessionId) {
        // 주문 세션이 끝나면 임시 대화 맥락을 정리한다.
        interruptAll();
        demo.reset();
        plan.reset();
        ui.resetLogs();
        assistance.reset(Date.now());
      }
    });

    // 사용자의 직접 터치: 진행 중인 AI 조작을 즉시 중단하고, 사용자의 입력을 우선한다.
    const onClick = (event: MouseEvent) => {
      if (!event.isTrusted || !(event.target instanceof Element) || !event.target.closest('#kiosk-root')) return;
      const actionId = event.target.closest<HTMLElement>('[data-action-id]')?.dataset.actionId;
      const before = useKiosk.getState().revision;
      setTimeout(() => assistance.onInput(useKiosk.getState().revision !== before, Date.now()), 80);
      if (ui.get().busy && interruptAll()) logEvent('ai_interrupted', { by: 'touch', actionId });
      if (ui.get().mode === 'offer' && actionId !== 'help-button') dismissOffer(); // 도움을 거절하고 직접 조작하는 경우
    };
    document.addEventListener('click', onClick, true);

    const onText = (event: Event) => {
      const text = (event as CustomEvent<string>).detail;
      if (typeof text !== 'string' || !text.trim()) return;
      event.preventDefault();
      void submit(text);
    };
    window.addEventListener('onorder:text', onText);

    const tick = setInterval(() => {
      const s = useKiosk.getState();
      const mode = ui.get().mode;
      if (mode === 'off') {
        const reason = assistance.check(s.screen, Date.now());
        if (reason) offer(reason);
      } else if (mode === 'active' && !ui.get().busy && !ui.get().speaking && !ui.get().listening && promptedScreen !== s.screen) {
        if (assistance.check(s.screen, Date.now()) === 'idle') {
          promptedScreen = s.screen;
          assistance.onInput(true, Date.now());
          hesitationPrompt(s.screen);
        }
      }
    }, 1000);

    return () => {
      unsubscribe();
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('onorder:text', onText);
      clearInterval(tick);
      clearTimeout(offerTimer);
      interruptAll();
      mic.stop();
      stopSpeaking(true);
    };
  }

  return {
    start,
    // Terra(JSON 조종) 경로의 진입 함수. 텍스트 입력과 음성 전사 결과를 모두 이 함수로 전달한다.
    submitUtterance: submit,
    // 외부 음성 module(GPT-Live 등)이 tool을 실행할 때 사용한다. interrupt()가 호출되면 진행 중인 호출은 cancelled로 끝난다.
    runTool: async (name: string, args: unknown): Promise<ToolResult> => {
      await ensureStarted();
      return tools.run(name, args, externalCtl.signal);
    },
    ensureStarted,
    interrupt: (by = 'external') => {
      stopSpeaking();
      const was = interruptAll();
      if (was) logEvent('ai_interrupted', { by });
      return was;
    },
    snapshot: currentSnapshot,
    stateDelta: (cause: 'user' | 'ai' | 'system' = 'system') => ctx.delta(currentSnapshot(), cause),
    stopBrowserMic: () => mic.stop(),
    context: ctx,
  };
}

let instance: ReturnType<typeof createController> | undefined;
export function getAssistant() {
  return (instance ??= createController());
}
