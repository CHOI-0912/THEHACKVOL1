import type { ReactNode } from 'react';
import { Check, Headset, House, Pause, ShoppingBag, Utensils, ZoomIn } from 'lucide-react';
import type { DiningMode, Screen } from '../../shared/types';
import { Brand } from './Start';
import './Frame.css';

export interface FrameProps {
  children: ReactNode;
  large: boolean;
  onLarge: () => void;
  onHome: () => void;
  onHelp: () => void;
  helpActive?: boolean;
  onMotion: () => void;
  reducedMotion: boolean;
  screen: Screen;
  diningMode: DiningMode | null;
  overlay?: ReactNode;
}

export default function Frame({
  children, large, onLarge, onHome, onHelp, helpActive = false, onMotion, reducedMotion, screen, diningMode, overlay,
}: FrameProps) {
  const start = screen === 'start';
  const settings = (
    <>
      <button type="button" data-action-id="toggle-large" aria-pressed={large} onClick={onLarge}>
        {large ? <Check /> : <ZoomIn />}큰 글씨
      </button>
      <button type="button" data-action-id="toggle-motion" aria-pressed={reducedMotion} onClick={onMotion}>
        {reducedMotion ? <Check /> : <Pause />}움직임 줄이기
      </button>
    </>
  );

  return (
    <div id="kiosk-root" className="on-frame" data-screen={screen} data-large={large} data-reduced-motion={reducedMotion}>
      {!start && (
        <header className="on-frame-head">
          <Brand className="on-frame-logo" />
          <span className="on-frame-mode">
            {diningMode === 'takeOut' && <><ShoppingBag />포장</>}
            {diningMode === 'eatIn' && <><Utensils />매장 식사</>}
          </span>
          {settings}
          <button type="button" data-action-id="nav-home" onClick={onHome}><House />처음으로</button>
        </header>
      )}
      <div className="on-frame-body">{children}</div>
      {screen !== 'done' && (
        <div className="on-frame-tools">
          {start && settings}
          <button type="button" className="on-frame-help" data-action-id="help-button" onClick={onHelp}
            data-voice-status={helpActive ? 'on' : 'off'} aria-pressed={helpActive}>
            <Headset aria-hidden />{helpActive ? '도움 끄기' : '도움'}
          </button>
        </div>
      )}
      {overlay}
    </div>
  );
}
