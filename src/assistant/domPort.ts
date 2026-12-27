// Action Executor: data-action-id로 실제 버튼을 찾고, 캐릭터가 그 버튼으로 이동해서 가리키고 누른 뒤, 화면 상태가 바뀐 것을 확인한다.
import { useKiosk } from '@/kiosk/store';
import { logEvent } from '@/kiosk/events';
import { withAiSource } from '@/kiosk/inputSource';
import type { KioskSnapshot } from '@shared/types';
import { ui } from './state';
import { AbortedError, throwIfAborted, type KioskPort, type KioskView, type PressResult } from './types';

const TIMING = { walk: 440, highlight: 150, press: 150, pressFallback: 900, settle: 140, stateWait: 800 };

// 결제 승인 권한은 AI에게 없다. 결제 수단을 고르는 버튼(pay-card, pay-check, pay-easy, pay-cash)까지만 누를 수 있고,
// 결제를 승인하는 버튼(pay-test-complete, virtual-*)은 누르지 않는다.
export const isForbiddenAction = (id: string) =>
  id.startsWith('virtual-') || (id.startsWith('pay-') && !/^pay-(card|check|easy|cash)$/.test(id));

const root = () => document.getElementById('kiosk-root');

export function findActionElement(actionId: string): HTMLElement | null {
  const el = root()?.querySelector<HTMLElement>(`[data-action-id="${CSS.escape(actionId)}"]`) ?? null;
  if (!el || el.getClientRects().length === 0) return null;
  return el;
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new AbortedError());
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new AbortedError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

// Guide component가 "손가락이 버튼에 닿았다"고 알려 주는 시점을 기다린다.
let pressContact: (() => void) | null = null;
export function notifyPressContact() {
  pressContact?.();
}

function waitContact(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      pressContact = null;
      resolve();
    };
    const timer = setTimeout(done, TIMING.pressFallback);
    const onAbort = () => {
      clearTimeout(timer);
      pressContact = null;
      reject(new AbortedError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
    pressContact = done;
  });
}

// 단순한 시간 대기가 아니라, store의 revision이 실제로 바뀌는 것을 기준으로 기다린다.
function waitRevision(from: number, signal: AbortSignal): Promise<boolean> {
  if (useKiosk.getState().revision !== from) return Promise.resolve(true);
  return new Promise((resolve, reject) => {
    const finish = (changed: boolean) => {
      clearTimeout(timer);
      unsubscribe();
      signal.removeEventListener('abort', onAbort);
      resolve(changed);
    };
    const unsubscribe = useKiosk.subscribe((s) => {
      if (s.revision !== from) finish(true);
    });
    const timer = setTimeout(() => finish(false), TIMING.stateWait);
    const onAbort = () => {
      clearTimeout(timer);
      unsubscribe();
      reject(new AbortedError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function currentView(): KioskView {
  const s = useKiosk.getState();
  return {
    screen: s.screen, revision: s.revision, category: s.category, diningMode: s.diningMode, draft: s.draft, cart: s.cart,
    menu: s.menu, history: s.history, helpMode: s.helpMode, settings: s.settings, orderNumber: s.orderNumber, sessionId: s.sessionId, storeId: s.storeId,
  };
}

export function currentSnapshot(): KioskSnapshot {
  const snap = useKiosk.getState().getSnapshot();
  const ids = Array.from(root()?.querySelectorAll<HTMLElement>('[data-action-id]') ?? [])
    .filter((el) => el.getClientRects().length > 0 && !(el as HTMLButtonElement).disabled)
    .map((el) => el.dataset.actionId!)
    .filter((id) => !isForbiddenAction(id));
  return { ...snap, availableActions: [...new Set(ids)] };
}

export function createDomPort(): KioskPort {
  return {
    view: currentView,
    snapshot: currentSnapshot,
    has: (actionId) => !isForbiddenAction(actionId) && !!findActionElement(actionId),
    endAssistance: () => {
      useKiosk.getState().setHelpMode(false);
    },
    async press(actionId, signal): Promise<PressResult> {
      throwIfAborted(signal);
      if (isForbiddenAction(actionId)) return { ok: false, error: '결제 승인은 고객이 직접 진행해야 합니다.' };
      let el = findActionElement(actionId);
      if (!el) return { ok: false, error: `화면에서 버튼을 찾지 못했습니다: ${actionId}` };
      if ((el as HTMLButtonElement).disabled) return { ok: false, error: `지금은 누를 수 없는 버튼입니다: ${actionId}` };
      ui.set({ queue: [actionId] });
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // 화면 밖에 있으면 먼저 scroll한다.
      // 1) 이동해서 가리킨다.
      ui.set({ charState: 'POINTING', actionId, targetSelector: null });
      await sleep(TIMING.walk + TIMING.highlight, signal);
      // 2) 누르는 동작. 손가락이 닿는 시점을 Guide가 알려 준다.
      const contact = waitContact(signal);
      ui.set({ charState: 'PRESSING', pressToken: ui.get().pressToken + 1 });
      await contact;
      await sleep(TIMING.press, signal);
      throwIfAborted(signal); // 취소된 작업이 뒤늦게 주문을 변경하지 않도록, 누르기 직전에 다시 확인한다.
      el = findActionElement(actionId);
      if (!el || (el as HTMLButtonElement).disabled) {
        ui.set({ charState: 'ERROR', queue: [] });
        return { ok: false, error: `버튼이 화면에서 사라졌습니다: ${actionId}` };
      }
      const before = useKiosk.getState().revision;
      el.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.94)' }, { transform: 'scale(1)' }], { duration: TIMING.press });
      withAiSource(() => el!.click());
      logEvent('ai_action', { actionId });
      // 3) 실제 화면 상태가 바뀐 것을 확인한다.
      const changed = await waitRevision(before, signal);
      await sleep(TIMING.settle, signal);
      ui.set({ queue: [], charState: 'POINTING' });
      return changed ? { ok: true } : { ok: false, error: `버튼을 눌렀지만 화면이 바뀌지 않았습니다: ${actionId}` };
    },
  };
}
