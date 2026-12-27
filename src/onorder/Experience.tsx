import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useKiosk } from '../kiosk/store';
import { currentSource } from '../kiosk/inputSource';
import { flushEvents, logEvent } from '../kiosk/events';
import Choices from './Choices';
import { foodUrl } from './Food';
import Frame from './Frame';
import { preloadGuide } from './Guide';
import Menu from './Menu';
import Pay from './Pay';
import { Preferences } from './Preferences';
import Review from './Review';
import Stage from './Stage';
import Start from './Start';
import './Experience.css';

interface ExperienceProps {
  storeId: string;
  demo?: boolean;
  assistant?: ReactNode;
  controls?: ReactNode;
  onHelp?: () => void;
}

const kiosk = useKiosk.getState;
const idleMs = 150_000;
const warningSeconds = 30;
type Prompt = 'cancel' | 'extend';

function OrderPrompt({ kind, onContinue, onReset }: {
  kind: Prompt; onContinue: () => void; onReset: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [seconds, setSeconds] = useState(warningSeconds);
  const extend = kind === 'extend';
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!extend) return;
    const end = Date.now() + warningSeconds * 1000;
    const timer = window.setInterval(() => {
      const remaining = Math.ceil((end - Date.now()) / 1000);
      if (remaining <= 0) onReset();
      else setSeconds(remaining);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [extend, onReset]);
  return (
    <dialog ref={dialog} className="on-order-prompt" aria-labelledby="order-question"
      onCancel={e => { e.preventDefault(); onContinue(); }}>
      <h2 id="order-question">{extend ? '시간이 더 필요하세요?' : '주문을 취소할까요?'}</h2>
      <p>{extend ? <><strong>{seconds}초</strong> 뒤에 처음 화면으로 돌아갑니다.</> : '담아 둔 메뉴가 모두 사라집니다.'}</p>
      <div>
        <button data-action-id={extend ? 'extend-time' : 'keep-order'} onClick={onContinue}>
          {extend ? '시간 연장' : '계속 주문'}
        </button>
        <button data-action-id="cancel-confirm" onClick={onReset}>주문 취소</button>
      </div>
    </dialog>
  );
}

export default function Experience({ storeId, demo = false, assistant, controls, onHelp }: ExperienceProps) {
  const screen = useKiosk(s => s.screen);
  const offline = useKiosk(s => s.configSource === 'seed');
  const diningMode = useKiosk(s => s.diningMode);
  const help = useKiosk(s => s.helpMode);
  const notice = useKiosk(s => s.notice);
  const payment = useKiosk(s => s.paymentStatus);
  const paymentMessage = useKiosk(s => s.paymentMessage);
  const resetSeconds = useKiosk(s => s.settings.resetSeconds);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [manualLarge, setManualLarge] = useState<boolean>();
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const large = manualLarge ?? help;
  const preferences = useMemo(() => ({ large, reducedMotion }), [large, reducedMotion]);
  const toggleLarge = () => setManualLarge(!large);
  const busy = payment === 'processing';
  const loaded = useRef<string | null>(null);

  useEffect(() => {
    if (loaded.current === storeId) return;
    loaded.current = storeId;
    void kiosk().load(storeId).then(() => {
      if (kiosk().storeId !== storeId) return;
      for (const item of kiosk().menu.filter(m => m.recommended).slice(0, 6)) {
        const url = foodUrl(item);
        if (url) new Image().src = url;
      }
    });
    void preloadGuide();
  }, [storeId]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!(event.target instanceof Element) || currentSource() !== 'user') return;
      const actionId = event.target.closest<HTMLElement>('#kiosk-root [data-action-id]')?.dataset.actionId;
      if (actionId) logEvent('user_touch', { actionId });
    }
    document.addEventListener('click', onClick, true);
    window.addEventListener('pagehide', flushEvents);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('pagehide', flushEvents);
      void flushEvents();
    };
  }, []);

  const reset = useCallback(() => {
    if (kiosk().paymentStatus === 'processing') return;
    setPrompt(null);
    setManualLarge(undefined);
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    kiosk().resetSession();
  }, []);

  async function resetDemo() {
    if (busy || !demo) return;
    const session = kiosk().sessionId;
    try {
      await fetch('/api/demo/reset', { method: 'POST' });
    } catch {
      // The kiosk can still start a fresh local session while offline.
    }
    if (kiosk().sessionId === session) reset();
  }

  function toggleHelp() {
    if (!help) logEvent('help_accepted', { actionId: 'help-button' });
    kiosk().setHelpMode(!help);
  }

  useEffect(() => {
    if (screen === 'payment' && payment === 'waiting') void kiosk().ensureOrder();
  }, [screen, payment]);

  useEffect(() => {
    if (screen !== 'done') return;
    const timer = window.setTimeout(reset, Math.max(5, resetSeconds || 15) * 1000);
    return () => window.clearTimeout(timer);
  }, [screen, resetSeconds, reset]);

  useEffect(() => {
    if (busy || screen === 'done' || (screen === 'start' && !help) || prompt === 'extend') return;
    let timer: number;
    function renew() {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setPrompt('extend'), idleMs);
    }
    renew();
    const unsubscribe = useKiosk.subscribe((next, prev) => {
      if (next.revision !== prev.revision) renew();
    });
    document.addEventListener('pointerdown', renew, true);
    document.addEventListener('keydown', renew, true);
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
      document.removeEventListener('pointerdown', renew, true);
      document.removeEventListener('keydown', renew, true);
    };
  }, [screen, busy, prompt, help]);

  function cancel() {
    if (busy) return;
    if (screen === 'done' || screen === 'start') reset();
    else setPrompt('cancel');
  }

  function back() {
    if (screen === 'menu') {
      if (kiosk().cart.length) cancel();
      else reset();
    } else kiosk().goBack();
  }

  const navigation = { large, onBack: back, onCancel: cancel };
  let content: ReactNode;
  switch (screen) {
    case 'start':
      content = <Start large={large} onEatIn={() => kiosk().start('eatIn')} onTakeOut={() => kiosk().start('takeOut')} />;
      break;
    case 'menu':
      content = <Menu {...navigation} onOrder={kiosk().requestConfirmation} />;
      break;
    case 'set': case 'side': case 'drink': case 'options':
      content = <Choices key={screen} {...navigation} />;
      break;
    case 'payment':
      content = <Pay large={large} reducedMotion={reducedMotion} onBack={back} busy={busy}
        onResult={kiosk().reportPayment} error={paymentMessage ?? undefined} />;
      break;
    default:
      content = <Review {...navigation} onConfirm={kiosk().confirmOrder} onPay={kiosk().choosePayMethod} onHome={reset} />;
  }

  return (
    <Preferences.Provider value={preferences}>
      <Stage demo={demo} large={large} onLarge={toggleLarge} onReset={resetDemo}
        controls={<>{offline && <p role="status">서버에 연결할 수 없어 예시 메뉴를 표시합니다.</p>}{controls}</>}>
        <Frame screen={screen} diningMode={diningMode} large={large} onLarge={toggleLarge} helpActive={help}
          reducedMotion={reducedMotion} onMotion={() => setReducedMotion(v => !v)}
          onHome={cancel} onHelp={onHelp ?? toggleHelp}
          overlay={<>
            {assistant}
            {notice && <p className="on-order-notice" role="alert">{notice}</p>}
            {prompt && <OrderPrompt kind={prompt} onContinue={() => setPrompt(null)} onReset={reset} />}
          </>}>
          {content}
        </Frame>
      </Stage>
    </Preferences.Provider>
  );
}
