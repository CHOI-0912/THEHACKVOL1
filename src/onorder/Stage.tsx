import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BarChart3, Check, Expand, Info, Minimize, RotateCcw, SlidersHorizontal, X, ZoomIn } from 'lucide-react';
import './Stage.css';

type StageProps = {
  children: ReactNode;
  demo: boolean;
  large: boolean;
  onLarge: () => void;
  onReset: () => void;
  controls?: ReactNode;
};

export default function Stage({ children, demo, large, onLarge, onReset, controls }: StageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [full, setFull] = useState(false);
  const [failed, setFailed] = useState(false);
  const [panel, setPanel] = useState<boolean | null>(null);

  useEffect(() => {
    function onChange() {
      const active = !!document.fullscreenElement;
      setFull(active);
      setPanel(active ? false : null);
    }
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  async function changeScreen() {
    try {
      setFailed(false);
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.current?.requestFullscreen();
    } catch {
      setFailed(true);
    }
  }

  function showPanel(open: boolean) {
    setPanel(open);
    requestAnimationFrame(() => (open ? close : toggle).current?.focus());
  }

  return (
    <div className="on-stage" ref={stage} data-demo={demo} data-panel={panel === null ? 'auto' : panel ? 'open' : 'hidden'}>
      <div className="on-stage-device">{children}</div>
      <p className="on-stage-powered">Powered by <b>TalKiosk</b></p>
      {demo && <>
        <button type="button" className="on-stage-toggle" ref={toggle} aria-label="시연 도구 열기"
          aria-controls="on-stage-panel" onClick={() => showPanel(true)}>
          <SlidersHorizontal size={19} /><span>시연 도구</span>
        </button>
        <aside className="on-stage-panel" id="on-stage-panel" aria-label="시연 도구"
          onKeyDown={event => { if (event.key === 'Escape') showPanel(false); }}>
          <header>
            <h2>TalKiosk 시연</h2>
            <button type="button" aria-label="시연 도구 닫기" ref={close} onClick={() => showPanel(false)}><X /></button>
          </header>
          <div className="on-stage-actions">
            <button type="button" onClick={changeScreen}>
              {full ? <Minimize /> : <Expand />}{full ? '전체 화면 종료' : '전체 화면'}
            </button>
            <button type="button" aria-pressed={large} onClick={onLarge}>
              {large ? <Check /> : <ZoomIn />}큰 글씨
            </button>
            <button type="button" onClick={onReset}><RotateCcw />시연 초기화</button>
            <a href="/" target="_blank" rel="noopener noreferrer"><Info />서비스 소개</a>
            <a href="/admin" target="_blank" rel="noopener noreferrer"><BarChart3 />관리자 페이지</a>
          </div>
          {failed && <p role="alert">이 브라우저에서는 전체 화면으로 전환할 수 없어요.</p>}
          {controls && <div className="on-stage-extra">{controls}</div>}
        </aside>
      </>}
    </div>
  );
}
