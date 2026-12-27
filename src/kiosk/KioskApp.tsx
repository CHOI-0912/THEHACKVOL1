import { Component, lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { ArrowLeft, HelpCircle, Home, Maximize, Mic, MicOff } from 'lucide-react';
import type { Screen } from '@shared/types';
import { useKiosk } from './store';
import { flushEvents, logEvent } from './events';
import { currentSource } from './inputSource';
import { CartScreen, DrinkScreen, MenuScreen, OptionsScreen, SetScreen, SideScreen, StartScreen } from './screens/OrderScreens';
import { ConfirmScreen, DoneScreen, PayMethodScreen, PaymentScreen } from './screens/PayScreens';
import './kiosk.css';

const FRAME_W = 1080;
const FRAME_H = 1920;

// AssistantLayer는 다른 모듈이 제공한다. 파일이 아직 없거나 오류가 발생해도 터치 주문은 계속 동작해야 한다.
const assistantModules = import.meta.glob('../assistant/AssistantLayer.tsx');
const assistantLoader = Object.values(assistantModules)[0] as (() => Promise<{ default: ComponentType }>) | undefined;
const AssistantLayer = assistantLoader ? lazy(assistantLoader) : null;

class AssistantBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error('AI 안내원 영역에서 오류가 발생했습니다. 터치 주문은 계속 사용할 수 있습니다.', error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const STEP_LABEL: Record<Screen, string> = {
  start: '',
  menu: '메뉴 선택',
  set: '단품 · 세트 선택',
  side: '사이드 선택',
  drink: '음료 선택',
  options: '추가 옵션',
  cart: '장바구니',
  confirm: '주문 확인',
  payMethod: '결제 수단 선택',
  payment: '결제',
  done: '주문 완료',
};

const SCREENS: Record<Screen, ComponentType> = {
  start: StartScreen,
  menu: MenuScreen,
  set: SetScreen,
  side: SideScreen,
  drink: DrinkScreen,
  options: OptionsScreen,
  cart: CartScreen,
  confirm: ConfirmScreen,
  payMethod: PayMethodScreen,
  payment: PaymentScreen,
  done: DoneScreen,
};

function useFrameScale() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const update = () => setScale(Math.min(window.innerWidth / FRAME_W, window.innerHeight / FRAME_H));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return scale;
}

function Header() {
  const screen = useKiosk((s) => s.screen);
  const logoText = useKiosk((s) => s.settings.logoText);
  const helpMode = useKiosk((s) => s.helpMode);
  const goBack = useKiosk((s) => s.goBack);
  const goHome = useKiosk((s) => s.goHome);
  const fs = helpMode ? 34 : 28;
  return (
    <div className="flex shrink-0 items-center justify-between bg-brand-red px-8 text-white" style={{ height: 120 }}>
      <div className="rounded-2xl bg-brand-yellow px-6 py-2 font-black text-brand-red" style={{ fontSize: 40 }}>
        {logoText}
      </div>
      <div className="font-extrabold" style={{ fontSize: helpMode ? 44 : 38 }}>
        {STEP_LABEL[screen]}
      </div>
      <div className="flex gap-4">
        {screen !== 'done' && (
          <button
            data-action-id="nav-back"
            onClick={() => goBack()}
            className="flex items-center gap-2 rounded-2xl bg-white/20 px-6 font-bold"
            style={{ height: 84, fontSize: fs }}
          >
            <ArrowLeft size={fs + 8} /> 이전
          </button>
        )}
        <button
          data-action-id="nav-home"
          onClick={() => goHome()}
          className="flex items-center gap-2 rounded-2xl bg-white/20 px-6 font-bold"
          style={{ height: 84, fontSize: fs }}
        >
          <Home size={fs + 8} /> 처음으로
        </button>
      </div>
    </div>
  );
}

// 모든 화면의 하단에 표시되는 도움 영역. 음성 안내의 활성화 상태와 도움 버튼을 표시한다.
function HelpBar() {
  const helpMode = useKiosk((s) => s.helpMode);
  const setHelpMode = useKiosk((s) => s.setHelpMode);
  const toggle = () => {
    if (!helpMode) logEvent('help_accepted', { actionId: 'help-button' });
    setHelpMode(!helpMode);
  };
  return (
    <div className="flex shrink-0 items-center justify-between bg-brand-dark px-8 text-white" style={{ height: 130 }}>
      <div className="flex items-center gap-4 font-bold" style={{ fontSize: helpMode ? 34 : 28 }} data-voice-status={helpMode ? 'on' : 'off'}>
        {helpMode ? <Mic size={44} className="text-brand-yellow" /> : <MicOff size={40} className="text-gray-400" />}
        {helpMode ? '도움 모드가 켜져 있습니다' : '음성 안내 꺼짐'}
      </div>
      <button
        data-action-id="help-button"
        aria-pressed={helpMode}
        onClick={toggle}
        className={`flex items-center gap-4 rounded-full px-10 font-black ${helpMode ? 'bg-white text-brand-dark' : 'bg-brand-yellow text-brand-dark'}`}
        style={{ height: 100, fontSize: helpMode ? 38 : 36 }}
      >
        <HelpCircle size={52} />
        {helpMode ? '도움 끄기' : '도움이 필요해요'}
      </button>
    </div>
  );
}

export default function KioskApp({ storeId, demo = false }: { storeId: string; demo?: boolean }) {
  const scale = useFrameScale();
  const screen = useKiosk((s) => s.screen);
  const configSource = useKiosk((s) => s.configSource);
  const notice = useKiosk((s) => s.notice);
  const load = useKiosk((s) => s.load);
  const resetSession = useKiosk((s) => s.resetSession);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    void load(storeId);
  }, [storeId, load]);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    const onLeave = () => void flushEvents();
    document.addEventListener('fullscreenchange', onChange);
    window.addEventListener('pagehide', onLeave);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      window.removeEventListener('pagehide', onLeave);
    };
  }, []);

  // 사용자가 직접 누른 버튼을 기록한다. AI 안내원이 누른 조작은 assistant 모듈이 ai_action으로 기록한다.
  const recordTouch = (e: React.MouseEvent) => {
    if (currentSource() !== 'user') return;
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action-id]');
    if (el) logEvent('user_touch', { actionId: el.dataset.actionId });
  };

  const resetDemo = async () => {
    try {
      await fetch('/api/demo/reset', { method: 'POST' });
    } catch {
      // 서버에 연결할 수 없어도 화면의 주문 세션은 초기화한다.
    }
    resetSession();
  };

  const ScreenComponent = SCREENS[screen];
  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-neutral-900">
      {/* 키오스크 frame 바깥의 시연용 조작 영역. 전체화면에서는 표시하지 않는다. */}
      {!fullscreen && (
        <div className="fixed left-3 top-3 z-50 flex flex-col items-start gap-2 text-xs text-white">
          {demo && <span className="rounded bg-yellow-400 px-2 py-1 font-bold text-black">데모 모드 (예시 매장 · 예시 메뉴)</span>}
          {configSource === 'seed' && <span className="rounded bg-red-600 px-2 py-1 font-bold">서버 연결 없음: 내장 예시 메뉴로 동작 중</span>}
          {demo && (
            <button onClick={resetDemo} className="rounded bg-white/20 px-2 py-1 hover:bg-white/30">
              데모 초기화
            </button>
          )}
          <button
            onClick={() => void document.documentElement.requestFullscreen?.()}
            className="flex items-center gap-1 rounded bg-white/20 px-2 py-1 hover:bg-white/30"
          >
            <Maximize size={14} /> 전체화면
          </button>
        </div>
      )}
      <div style={{ width: FRAME_W * scale, height: FRAME_H * scale }}>
        <div
          id="kiosk-root"
          data-screen={screen}
          onClickCapture={recordTouch}
          className="relative flex select-none flex-col overflow-hidden bg-white text-brand-dark"
          style={{ width: FRAME_W, height: FRAME_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}
        >
          {screen !== 'start' && <Header />}
          <div className="min-h-0 flex-1">
            <ScreenComponent />
          </div>
          <HelpBar />
          {notice && (
            <div
              role="alert"
              className="pointer-events-none absolute left-1/2 top-[160px] z-40 -translate-x-1/2 rounded-3xl bg-brand-dark px-12 py-6 text-center font-bold text-white shadow-2xl"
              style={{ fontSize: 36, maxWidth: 900, wordBreak: 'keep-all' }}
            >
              {notice}
            </div>
          )}
          {AssistantLayer && (
            <AssistantBoundary>
              <Suspense fallback={null}>
                <AssistantLayer />
              </Suspense>
            </AssistantBoundary>
          )}
        </div>
      </div>
    </div>
  );
}
