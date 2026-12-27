import { memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import './Guide.css';

type Point = [number, number];
type Frame = { center: Point; feet: Point; face: Point; bubble: Point; fingertip: Point | null };
type Atlas = Record<string, Frame>;
type Rect = { x: number; y: number; w: number; h: number };
export type GuideState = 'idle' | 'greeting' | 'listening' | 'speaking' | 'thinking' |
  'confused' | 'confirm' | 'success' | 'goodbye' | 'smile' | 'point' | 'press';

export interface GuideProps {
  visible?: boolean;
  state?: GuideState;
  text?: string;
  /** Characters of `text` already spoken. The rest is shown in gray. Omit or pass null to show all text as spoken. */
  spoken?: number | null;
  actions?: ReactNode;
  target?: string | HTMLElement | null;
  actionId?: string;
  /** Remote audio only. The caller retains ownership of playback, tracks and context. */
  audio?: MediaStream | AudioNode | null;
  /** True when a voice response continues while the guide points at a control. */
  speaking?: boolean;
  level?: number;
  large?: boolean;
  reducedMotion?: boolean;
  /** Visual contact only. The assistant owns authorization, validation and dispatch. */
  onPress?: () => void;
}

const url = (name: string) => '/character/' + name + '.webp';
let atlasRequest: Promise<Atlas> | undefined;
export function preloadGuide(): Promise<Atlas> {
  if (!atlasRequest) {
    for (const name of ['idle_01', 'greeting', 'listening', 'talk_closed', 'talk_medium', 'point_right']) {
      const image = new Image();
      image.src = url(name);
    }
    atlasRequest = fetch('/character/metadata.json')
      .then(res => res.ok ? res.json() : Promise.reject(res.status))
      .catch(() => { atlasRequest = undefined; return {}; });
  }
  return atlasRequest;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const area = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const center = (rect: Rect): Point => [rect.x + rect.w / 2, rect.y + rect.h / 2];
const directions: Record<string, Point> = {
  left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1],
  up_left: [-1, -1], up_right: [1, -1], down_left: [-1, 1], down_right: [1, 1],
};

type Layout = {
  x: number; y: number; size: number; pose: string; contact: Point;
  bubble: Rect; tail: string; tailOffset: number; target: Rect | null;
};

// Compute in the kiosk's unscaled coordinate system, including in scaled desktop previews.
function place(root: HTMLElement, caption: HTMLElement, el: HTMLElement | null,
  atlas: Atlas, previous: Layout | null, pressing: boolean) {
  const kiosk = root.closest('#kiosk-root') || root.parentElement!;
  const outer = root.getBoundingClientRect();
  const w = root.clientWidth, h = root.clientHeight;
  if (!outer.width || !outer.height) return null;
  const bounds = { x: 0, y: 0, w, h };
  const read = (node: Element): Rect => {
    const r = node.getBoundingClientRect();
    return { x: (r.left - outer.left) * w / outer.width, y: (r.top - outer.top) * h / outer.height,
      w: r.width * w / outer.width, h: r.height * h / outer.height };
  };
  // Scrollable lists may contain dozens of off-screen choices. Their unclipped
  // DOM rectangles otherwise appear to cover the basket, header and assistant.
  const panel = kiosk.querySelector('.om-catalog, .oc-scroll, .on-review-lines, .on-review-methods');
  const viewport = panel && read(panel);
  const reserved = panel ? parseFloat(getComputedStyle(panel).marginBottom) : 0;
  const lane = viewport && reserved > 24 ? { x: 0, y: viewport.y + viewport.h, w, h: reserved } : null;
  const visible = (node: Element) => {
    const r = read(node);
    if (!viewport || !panel?.contains(node)) return r;
    const y = Math.max(r.y, viewport.y);
    return { ...r, y, h: Math.max(0, Math.min(r.y + r.h, viewport.y + viewport.h) - y) };
  };
  const rect = el && visible(el);
  const target = rect && area(rect, bounds) > 0 ? rect : null;
  const instruction = el?.closest('.on-terminal')?.querySelector('figcaption');
  const terminal = instruction && read(instruction);
  const obstacles = Array.from(kiosk.querySelectorAll('button, input, [role="button"], [data-guide-avoid], h1, .on-pay-total, .on-pay-actions p, .on-terminal figcaption, .oc-summary, .oc-current'))
    .filter(node => node !== el && !el?.contains(node) && !root.contains(node))
    .map(visible).filter(r => area(r, bounds) > 0);
  const home = kiosk.querySelector('[data-guide-home]');
  const slot = home && read(home);
  const bw = caption.offsetWidth, bh = caption.offsetHeight;
  if (terminal) {
    for (const shape of kiosk.querySelectorAll('.on-terminal svg > g:last-child, .on-terminal svg > rect:first-of-type')) {
      obstacles.push(read(shape));
    }
  }
  const gap = Math.max(7, w * .016);
  const normal = Math.min(w * .37, h * .225);
  if (!target && lane) {
    const size = Math.min(normal, (lane.h - gap) / .82);
    const y = lane.y + lane.h / 2 - size * .53;
    const x = w - size * .69 - gap * 2;
    const bubble = { x: x + size * .34 - bw - gap, y: lane.y + (lane.h - bh) / 2, w: bw, h: bh };
    const tailOffset = clamp(y + size * .27 - bubble.y, gap * 2, bh - gap * 2);
    return { x, y, size, pose: 'idle_01', contact: [0, 0] as Point, bubble, tail: 'right', tailOffset, target };
  }
  let best = Infinity;
  let layout: Layout | null = null;

  function consider(size: number, pose: string, tx: number, ty: number, bias: number) {
    const frame = atlas[pose] ?? atlas.idle_01;
    const tip = (target && frame?.fingertip) || frame?.center || [.5, .5];
    // Keep transparent margins out of the overlap calculation.
    const cx = frame?.center[0] ?? .5;
    const top = (frame?.face[1] ?? .26) - .15;
    const bottom = frame?.feet[1] ?? .93;
    const ox = tx - tip[0] * size, oy = ty - tip[1] * size;
    const x = clamp(ox, gap - (cx - .18) * size, w - gap - (cx + .18) * size);
    const y = clamp(oy, gap - top * size, h - gap - bottom * size);
    const contact: Point = [x + tip[0] * size, y + tip[1] * size];
    const body = { x: x + (cx - .16) * size, y: y + top * size, w: size * .32, h: (bottom - top) * size };
    const travel = previous ? Math.hypot(x - previous.x, y - previous.y) : 0;
    const cost = bias + (normal - size) * w * .08 + travel * w * .003 +
      (body.w * body.h - area(body, bounds)) * 100 +
      (target ? area(target, body) * 1000 + Math.hypot(contact[0] - tx, contact[1] - ty) * w * 25 : 0) +
      obstacles.reduce((n, r) => n + area(body, r) * 6, 0);
    if (cost >= best) return;
    const [ax, ay] = frame?.bubble ?? frame?.face ?? [.5, .26];
    const fx = x + ax * size, fy = y + ay * size;
    const arm = target && {
      x: Math.min(contact[0], x + cx * size), y: Math.min(contact[1], y + .38 * size) - size * .04,
      w: Math.abs(contact[0] - x - cx * size), h: Math.abs(contact[1] - y - .38 * size) + size * .08,
    };
    const options: [string, number, number][] = terminal && bh ? [
      ['dock', (w - bw) / 2, terminal.y + (terminal.h - bh) / 2],
    ] : [
      ['right', body.x - gap - bw, fy - bh / 2],
      ['left', body.x + body.w + gap, fy - bh / 2],
      ['right', body.x - gap - bw, body.y + gap],
      ['left', body.x + body.w + gap, body.y + gap],
      ['bottom', fx - bw / 2, body.y - gap - bh],
      ['top', fx - bw / 2, body.y + body.h + gap],
    ];
    if (lane && lane.h >= bh) options.push(['dock', (w - bw) / 2, lane.y + (lane.h - bh) / 2]);
    for (const [tail, bx, by] of options) {
      const bubble = { x: clamp(bx, gap, w - bw - gap), y: clamp(by, gap, h - bh - gap), w: bw, h: bh };
      const score = cost + (tail === 'dock' ? w * w * .01 : 0) + (bh ? area(bubble, body) * 100 + (arm ? area(bubble, arm) * 20 : 0) +
        (target ? area(bubble, target) * 1000 : 0) +
        obstacles.reduce((n, r) => n + area(bubble, r) * 12, 0) +
        Math.hypot(bubble.x - bx, bubble.y - by) * w * .01 : 0);
      if (score >= best) continue;
      best = score;
      const side = tail === 'left' || tail === 'right';
      const tailOffset = clamp(side ? fy - bubble.y : fx - bubble.x, gap * 2, (side ? bh : bw) - gap * 2);
      layout = { x, y, size, pose, contact, bubble, tail, tailOffset, target };
    }
  }

  for (const size of target || slot ? [normal, normal * .77, normal * .56] : [normal, normal * .77]) {
    if (target) {
      const [x, y] = center(target);
      for (const [dir, [dx, dy]] of Object.entries(directions)) {
        if (pressing && dx && dy) continue;
        const pose = (pressing ? 'press_' : 'point_') + dir;
        if (!atlas[pose]?.fingertip) continue;
        // A lower-row button may be reachable only along its upper edge.
        for (const edge of dx && dy ? [0] : [0, -.47, .47]) {
          consider(size, pose, x + (dx ? -dx * .47 : edge) * target.w,
            y + (dy ? -dy * .497 : edge) * target.h, Math.abs(edge) * w * w * .001);
        }
      }
      if (layout) continue;
    }
    if (slot?.w && slot.h && area(slot, bounds) >= slot.w * slot.h * .98) {
      const [sx, sy] = center(slot);
      // Leave room above the cap for the caption inside an unused menu cell.
      const dockY = Math.min(sy + bh / 2, slot.y + slot.h - size * .4 - gap);
      consider(size, 'idle_01', sx, dockY, -w * w * .04);
    }
    for (const side of [.89, .11]) {
      for (const row of [.78, .65, .52, .39, .26, .13, .88]) {
        consider(size, 'idle_01', w * side, h * row, (1 - side + Math.abs(.78 - row)) * w * w * .012);
      }
    }
  }
  return layout as Layout | null;
}

// Sample only while talking. Never connect another signal to the speakers.
function useMouth(speaking: boolean, audio: GuideProps['audio'], level?: number) {
  const [amplitude, setAmplitude] = useState(0);
  const external = level != null;
  useEffect(() => {
    setAmplitude(0);
    if (!speaking || external || !audio) return;
    let owned: AudioContext | undefined;
    let source: AudioNode | undefined;
    let analyser: AnalyserNode | undefined;
    let timer: number | undefined;
    const stop = () => {
      clearInterval(timer);
      if (analyser && source) source.disconnect(analyser);
      analyser?.disconnect();
      if (owned) void owned.close();
    };
    try {
      if ('context' in audio) source = audio;
      else {
        owned = new AudioContext();
        source = owned.createMediaStreamSource(audio);
        if (owned.state === 'suspended') void owned.resume().catch(() => {});
      }
      const meter = source.context.createAnalyser();
      meter.fftSize = 1024;
      source.connect(meter);
      analyser = meter;
      const samples = new Float32Array(meter.fftSize);
      timer = window.setInterval(() => {
        meter.getFloatTimeDomainData(samples);
        let energy = 0;
        for (const value of samples) energy += value * value;
        setAmplitude(Math.round(Math.sqrt(energy / samples.length) * 100) / 10);
      }, 75);
    } catch { stop(); return; }
    return stop;
  }, [audio, speaking, external]);
  const value = level ?? amplitude;
  return value < .045 ? 'talk_closed' : value < .2 ? 'talk_small' : value < .5 ? 'talk_medium' : 'talk_open';
}

function ActiveGuide({ state = 'idle', text = '', spoken, actions, target, actionId, audio, level, speaking = state === 'speaking', large, reducedMotion, onPress }: GuideProps) {
  const root = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const [atlas, setAtlas] = useState<Atlas>({});
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reduced = reducedMotion || systemReduced;
  const [layout, setLayout] = useState<Layout | null>(null);
  const prev = useRef<Layout | null>(null);
  const [walking, setWalking] = useState('');
  const [frame, setFrame] = useState('idle_01');
  const [pressed, setPressed] = useState(false);
  const callback = useRef(onPress);
  callback.current = onPress;
  const mouth = useMouth(speaking, audio, level);
  const pressing = state === 'press';

  useEffect(() => {
    void preloadGuide().then(setAtlas);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReduced(mq.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useLayoutEffect(() => {
    const layer = root.current!;
    const kiosk = layer.closest('#kiosk-root') || layer.parentElement!;
    const selector = actionId ? '[data-action-id="' + CSS.escape(actionId) + '"]' : target;
    let raf = 0, hold: ReturnType<typeof setTimeout> | undefined;
    const measure = (settled?: unknown) => {
      const el = typeof selector === 'string' ? kiosk.querySelector<HTMLElement>(selector) : selector;
      clearTimeout(hold);
      // The pressed button disappears when the screen changes. Stay put for a moment
      // so the guide walks straight to the next button instead of detouring home.
      if (actionId && !el && prev.current && settled !== true) {
        setLayout(l => l?.target ? { ...l, target: null } : l);
        hold = setTimeout(() => measure(true), 2500);
        return;
      }
      const next = place(layer, caption.current!, el ?? null, atlas, prev.current, pressing);
      if (next) setLayout(next);
    };
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(layer);
    resize.observe(caption.current!);
    const panel = kiosk.querySelector('.om-catalog, .oc-scroll, .on-review-lines, .on-review-methods');
    if (panel) resize.observe(panel);
    const observer = new MutationObserver(changes => {
      if (changes.some(change => !layer.contains(change.target))) schedule();
    });
    observer.observe(kiosk, { childList: true, subtree: true });
    kiosk.addEventListener('scroll', schedule, true);
    measure();
    return () => {
      resize.disconnect();
      observer.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(hold);
      kiosk.removeEventListener('scroll', schedule, true);
    };
  }, [actionId, target, atlas, pressing, large]);

  const x = layout?.x, y = layout?.y;
  useLayoutEffect(() => {
    if (!layout) return;
    const last = prev.current;
    prev.current = layout;
    if (!last || reduced || Math.hypot(last.x - layout.x, last.y - layout.y) < layout.size * .14) {
      setWalking('');
      return;
    }
    setWalking(last.x > layout.x ? 'walk_left_' : 'walk_right_');
    const timer = setTimeout(() => setWalking(''), 420);
    return () => clearTimeout(timer);
  }, [x, y, reduced]);

  useEffect(() => setPressed(false), [pressing, target, actionId]);

  useEffect(() => {
    if (pressed || !pressing || walking || !layout?.pose.startsWith('press_')) return;
    const timer = setTimeout(() => {
      setPressed(true);
      callback.current?.();
    }, reduced ? 0 : 105);
    return () => clearTimeout(timer);
  }, [pressed, pressing, walking, layout?.pose, target, actionId, reduced]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (walking) {
      let step = false;
      const walk = () => {
        setFrame(walking + (step ? '02' : '01'));
        step = !step;
        timer = setTimeout(walk, 125);
      };
      walk();
    } else if (state === 'idle' && !reduced && !layout?.target) {
      let alternate = false;
      const idle = () => {
        setFrame(alternate ? 'idle_02' : 'idle_01');
        alternate = !alternate;
        timer = setTimeout(() => {
          setFrame('blink');
          timer = setTimeout(idle, 125);
        }, 2900 + Math.random() * 2200);
      };
      idle();
    } else setFrame('idle_01');
    return () => clearTimeout(timer);
  }, [state, walking, reduced, !!layout?.target]);

  const gesturing = state === 'greeting' || state === 'success' || state === 'confirm' || state === 'goodbye';
  const pose = walking ? frame : layout?.target ? layout.pose : gesturing ? state : speaking ? mouth :
    state === 'idle' || state === 'press' || state === 'point' ? frame : state;
  const ring = layout?.target;
  const translate = (x: number, y: number) => 'translate3d(' + x + 'px,' + y + 'px,0)';
  return (
    <div ref={root} className="on-guide" data-reduced={!!reduced} data-large={!!large}
      data-menu-target={actionId?.startsWith('item-') || undefined}
      data-targeting={!!(actionId || target)}
      data-help-target={actionId === 'help-button' || undefined}
      data-terminal={!!text && target === '[data-terminal-slot]' || undefined}
      data-state={walking ? 'walking' : ring ? 'pointing' : state}>
      {ring && <div className="on-guide__focus" style={{ transform: translate(ring.x, ring.y), width: ring.w, height: ring.h }} />}
      {layout && <div className="on-guide__actor" style={{
        width: layout.size, height: layout.size, transform: translate(layout.x, layout.y),
        transitionDuration: walking ? '420ms' : '0ms',
      }}>
        <img alt="" draggable={false} src={url(pose)} onError={event => {
          const img = event.currentTarget;
          if (!img.src.endsWith('/idle_01.webp')) img.src = url('idle_01');
        }} />
        {speaking && (ring || gesturing) && !walking && <img alt="" className="on-guide__mouth" draggable={false} src={url(mouth)} />}
      </div>}
      {pressed && ring && layout && <div className="on-guide__pulse" style={{ left: layout.contact[0], top: layout.contact[1] }} />}
      <div className="on-guide__caption" ref={caption} role="status" aria-live="polite"
        data-tail={layout?.tail} hidden={!text && !actions && state !== 'listening'}
        style={{ visibility: layout ? 'visible' : 'hidden',
          transform: layout && translate(layout.bubble.x, layout.bubble.y) || undefined }}>
        <div className="on-guide__lines"><span>{spoken == null ? text : <>{text.slice(0, spoken)}<span className="on-guide__pending">{text.slice(spoken)}</span></>}</span></div>
        {state === 'listening' && <span aria-hidden="true" className="on-guide__wave"><i /><i /><i /><i /><i /></span>}
        {actions && <div className="on-guide__actions">{actions}</div>}
        <i className="on-guide__tail" style={layout?.tail === 'left' || layout?.tail === 'right' ?
          { top: layout.tailOffset } : { left: layout?.tailOffset }} />
      </div>
    </div>
  );
}

function Guide(props: GuideProps) {
  return props.visible === false ? null : <ActiveGuide {...props} />;
}
export default memo(Guide);
