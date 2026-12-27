import { memo, useId } from 'react';
import type { PaymentStatus, TerminalPosition } from '@shared/types';
import './Terminal.css';

export type CardDirection = 'up' | 'down' | 'left' | 'right';

export interface TerminalProps {
  position?: TerminalPosition;
  direction?: CardDirection;
  status?: PaymentStatus;
  reducedMotion?: boolean;
  large?: boolean;
  className?: string;
}

const slots = {
  'bottom-center': [360, 292, '아래쪽 가운데', 'up'],
  'bottom-left': [278, 292, '아래쪽 왼편', 'up'],
  'bottom-right': [442, 292, '아래쪽 오른편', 'up'],
  'side-left': [215, 174, '왼쪽 옆면', 'right'],
  'side-right': [505, 174, '오른쪽 옆면', 'left'],
} as const;
const angles = { up: 0, down: 180, left: -90, right: 90 };
const arrows = { up: '위로', down: '아래로', left: '왼쪽으로', right: '오른쪽으로' };

export function terminalInstruction(
  position: TerminalPosition = 'bottom-center',
  status: PaymentStatus = 'waiting',
  direction?: CardDirection,
) {
  const [, , location, inward] = slots[position];
  if (status === 'processing') return '결제 중이에요. 카드를 그대로 두세요';
  if (status === 'success') return '결제가 끝났어요. 카드를 빼 주세요';
  if (status === 'cancelled' || status === 'failed') return '카드를 빼 주세요';
  const motion = direction && direction !== inward ? `${arrows[direction]} ` : '';
  return `${location} 단말기에 카드를 ${motion}넣어 주세요`;
}

export default memo(function Terminal({
  position = 'bottom-center',
  direction,
  status = 'waiting',
  reducedMotion = false,
  large = false,
  className = '',
}: TerminalProps) {
  const clip = useId().replace(/:/g, '');
  const [x, y, , inward] = slots[position];
  const pull = status === 'success' || status === 'cancelled' || status === 'failed';
  const busy = status === 'processing';
  const angle = angles[direction ?? inward];

  return (
    <figure className={`on-terminal ${className}`} data-motion={reducedMotion ? 'off' : 'on'}
      data-phase={pull ? 'remove' : busy ? 'hold' : 'insert'} data-large={large}>
      <figcaption role="status" aria-atomic="true">
        {terminalInstruction(position, status, direction)}
      </figcaption>
      <svg viewBox={position.startsWith('side') ? '35 0 650 350' : '84 0 552 465'} aria-hidden="true" focusable="false">
        <defs>
          <clipPath id={clip}><rect x="-49" y="0" width="98" height="167" /></clipPath>
        </defs>
        {/* A front view of the screen and its lower hardware panel. */}
        <rect x="215" y="18" width="290" height="302" rx="23" fill="#e3e7ea" stroke="#535962" strokeWidth="6" />
        <rect x="215" y="18" width="290" height="232" rx="21" fill="#32373e" />
        <rect x="232" y="35" width="256" height="198" rx="8" fill="white" />
        <rect x="247" y="50" width="226" height="115" rx="6" fill="#ffc928" />
        <g stroke="#472918" strokeWidth="4" strokeLinejoin="round">
          <path d="M309 97 Q312 65 360 65 Q408 65 411 97 Z" fill="#ffac47" />
          <path d="M309 128 H411 Q411 147 394 147 H326 Q309 147 309 128Z" fill="#ffac47" />
          <rect x="305" y="109" width="110" height="17" rx="8.5" fill="#9d482b" />
          <path d="M308 101 H412 L409 110 H387 L374 120 L364 110 H311Z" fill="#fff08a" />
        </g>
        <path d="M343 79 l4 -2 M362 85 l4 -2 M379 78 l4 2" stroke="#fff6d8" strokeWidth="4" strokeLinecap="round" />
        <rect x="247" y="179" width="100" height="11" rx="5" fill="#424950" />
        <rect x="247" y="202" width="70" height="9" rx="4" fill="#b4bcc4" />
        <rect x="374" y="179" width="99" height="37" rx="6" fill="#d92323" />
        <path d="M413 197 l7 7 14 -15" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <g transform={`translate(${x} ${y}) rotate(${angle})`}>
          <rect x="-68" y="-27" width="136" height="54" rx="14" fill="#ffc928" stroke="#aa1717" strokeWidth="5" />
          <rect data-terminal-slot="" x="-55" y="-10" width="110" height="20" rx="7" fill="#202020" />
          <g clipPath={`url(#${clip})`}>
            <g className="on-terminal__card">
              <rect x="-41" y="2" width="82" height="130" rx="9" fill="#125385" stroke="#102e4d" strokeWidth="3" />
              <path d="M-39 90 Q0 56 39 70 V88 Q0 79 -39 115Z" fill="#2587bf" />
              <rect x="-27" y="21" width="23" height="28" rx="4" fill="#ffe496" stroke="#ffeab3" strokeWidth="2" />
              <path d="M-27 31 H-4 M-27 40 H-4 M-15 21 V31 M-15 40 V49" stroke="#996b23" strokeWidth="1.5" />
              <path d="M-26 115 H4" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
            </g>
          </g>
          {!busy && (
            <g transform={`translate(81 85) rotate(${pull ? 180 : 0})`}>
              <path d="M0 -46 L34 -8 H14 V38 H-14 V-8 H-34Z" fill="#d92323" stroke="white" strokeWidth="5" strokeLinejoin="round" />
            </g>
          )}
        </g>
      </svg>
    </figure>
  );
});
