// Order Controller: 원하는 주문 상태에 도달할 때까지, 매 단계마다 최신 화면 상태를 다시 읽고 실제 버튼을 하나씩 누른다.
// 고정된 순서를 미리 계획해 두지 않으므로, 사용자가 중간에 개입하더라도 최신 상태를 기준으로 이어서 진행할 수 있다.
import type { CartLine } from '@shared/types';
import { defaultDrink, defaultSide, findItem } from './menuSearch';
import { type KioskPort, type LineTarget, type PressResult, throwIfAborted } from './types';

export type NeedInfo = 'dining_mode' | 'set_or_single' | 'drink';

export interface DriveResult {
  success: boolean;
  needInfo?: NeedInfo;
  error?: string;
  lineId?: string;
}

const MAX_STEPS = 40;

async function pressAny(port: KioskPort, ids: string[], signal: AbortSignal): Promise<PressResult> {
  const id = ids.find((x) => port.has(x));
  if (!id) return { ok: false, error: `화면에서 버튼을 찾지 못했습니다: ${ids.join(', ')}` };
  return port.press(id, signal);
}

export function validateTarget(port: KioskPort, t: LineTarget): string | null {
  const menu = port.view().menu;
  const item = findItem(menu, t.itemId);
  if (!item) return `존재하지 않는 메뉴입니다: ${t.itemId}`;
  if (item.soldOut) return `${item.name}은(는) 품절입니다.`;
  if (t.isSet && !item.setAvailable) return `${item.name}은(는) 세트로 주문할 수 없습니다.`;
  for (const [id, cat] of [[t.sideId, 'side'], [t.drinkId, 'drink']] as const) {
    if (!id) continue;
    const sub = findItem(menu, id);
    if (!sub || sub.category !== cat) return `존재하지 않는 ${cat === 'side' ? '사이드' : '음료'}입니다: ${id}`;
    if (sub.soldOut) return `${sub.name}은(는) 품절입니다.`;
  }
  for (const o of t.optionIds ?? []) {
    if (!item.options.some((x) => x.id === o)) return `${item.name}에 없는 옵션입니다: ${o}`;
  }
  if (t.quantity != null && (!Number.isInteger(t.quantity) || t.quantity < 1 || t.quantity > 20)) return '수량은 1개 이상 20개 이하만 가능합니다.';
  return null;
}

async function pressCartButton(port: KioskPort, lineId: string, kind: 'plus' | 'minus' | 'remove', signal: AbortSignal): Promise<PressResult> {
  const id = `cart-line-${lineId}-${kind}`;
  if (!port.has(id) && port.has('cart-open')) {
    const opened = await port.press('cart-open', signal);
    if (!opened.ok) return opened;
  }
  if (!port.has(id)) return { ok: false, error: `화면에서 버튼을 찾지 못했습니다: ${id}` };
  return port.press(id, signal);
}

export async function addLine(port: KioskPort, t: LineTarget, signal: AbortSignal, opts = { askDrink: true }): Promise<DriveResult> {
  const invalid = validateTarget(port, t);
  if (invalid) return { success: false, error: invalid };
  const menu = port.view().menu;
  const item = findItem(menu, t.itemId)!;
  const before = new Map(port.view().cart.map((l) => [l.lineId, l.quantity]));
  const want = t.quantity ?? 1;
  let fails = 0;
  let lastError: string | undefined;

  for (let step = 0; step < MAX_STEPS; step++) {
    throwIfAborted(signal);
    const v = port.view();
    const grown = v.cart.find((l) => l.itemId === t.itemId && l.quantity > (before.get(l.lineId) ?? 0));
    let r: PressResult;
    if (grown && !v.draft) {
      const added = grown.quantity - (before.get(grown.lineId) ?? 0);
      if (added >= want) return { success: true, lineId: grown.lineId };
      r = await pressCartButton(port, grown.lineId, 'plus', signal);
      if (!r.ok) return { success: false, error: r.error, lineId: grown.lineId };
      continue;
    }
    const draft = v.draft;
    if (draft && draft.itemId !== t.itemId) {
      r = await port.press('nav-back', signal);
    } else {
      switch (v.screen) {
        case 'start':
          r = await port.press('start-order', signal); // 주문은 일단 포장으로 시작하고, 포장 여부는 결제 전에 선택한다
          break;
        case 'menu':
          if (draft) r = await pressAny(port, ['add-to-cart', 'options-done'], signal);
          else if (port.has(`item-${item.id}`)) r = await port.press(`item-${item.id}`, signal);
          else if (v.category !== item.category) r = await port.press(`category-${item.category}`, signal);
          else r = { ok: false, error: `${item.name} 버튼을 화면에서 찾지 못했습니다.` };
          break;
        case 'set':
          if (!draft) r = await port.press('nav-back', signal);
          else if (t.isSet == null) return { success: false, needInfo: 'set_or_single' };
          else r = await port.press(t.isSet ? 'choice-set' : 'choice-single', signal);
          break;
        case 'side': {
          const side = t.sideId ?? defaultSide(menu)?.id;
          r = draft && side ? await port.press(`side-${side}`, signal) : await port.press('nav-back', signal);
          break;
        }
        case 'drink': {
          if (!draft) r = await port.press('nav-back', signal);
          else if (!t.drinkId && opts.askDrink) return { success: false, needInfo: 'drink' };
          else r = await port.press(`drink-${t.drinkId ?? defaultDrink(menu)?.id}`, signal);
          break;
        }
        case 'options': {
          if (!draft) {
            r = await port.press('nav-back', signal);
            break;
          }
          const missing = (t.optionIds ?? []).filter((o) => !draft.optionIds.includes(o));
          if (missing.length) r = await port.press(`option-${missing[0]}`, signal);
          else if (draft.quantity < want && port.has('draft-qty-plus')) r = await port.press('draft-qty-plus', signal);
          else r = await pressAny(port, ['options-done', 'add-to-cart'], signal);
          break;
        }
        case 'cart':
        case 'payMethod':
          r = await port.press('nav-back', signal);
          break;
        case 'confirm':
          r = await pressAny(port, ['confirm-edit', 'nav-back'], signal);
          break;
        default:
          return { success: false, error: '지금 화면에서는 메뉴를 추가할 수 없습니다.' };
      }
    }
    if (r.ok) fails = 0;
    else {
      lastError = r.error;
      if (++fails >= 2) return { success: false, error: lastError };
    }
  }
  return { success: false, error: lastError ?? '주문을 완료하지 못했습니다.' };
}

export async function removeLine(port: KioskPort, lineId: string, signal: AbortSignal): Promise<DriveResult> {
  if (!port.view().cart.some((l) => l.lineId === lineId)) return { success: false, error: '장바구니에 없는 항목입니다.' };
  const r = await pressCartButton(port, lineId, 'remove', signal);
  return { success: r.ok && !port.view().cart.some((l) => l.lineId === lineId), error: r.error, lineId };
}

export async function setQuantity(port: KioskPort, lineId: string, quantity: number, signal: AbortSignal): Promise<DriveResult> {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 20) return { success: false, error: '수량은 0개 이상 20개 이하만 가능합니다.' };
  if (quantity === 0) return removeLine(port, lineId, signal);
  for (let step = 0; step < MAX_STEPS; step++) {
    throwIfAborted(signal);
    const line = port.view().cart.find((l) => l.lineId === lineId);
    if (!line) return { success: false, error: '장바구니에 없는 항목입니다.' };
    if (line.quantity === quantity) return { success: true, lineId };
    const r = await pressCartButton(port, lineId, line.quantity < quantity ? 'plus' : 'minus', signal);
    if (!r.ok) return { success: false, error: r.error, lineId };
  }
  return { success: false, error: '수량을 변경하지 못했습니다.', lineId };
}

// 화면에는 장바구니 항목을 직접 수정하는 버튼이 없으므로, 기존 항목을 삭제한 뒤에 변경된 구성으로 다시 담는다.
export async function modifyLine(port: KioskPort, lineId: string, patch: Partial<Omit<CartLine, 'lineId'>>, signal: AbortSignal): Promise<DriveResult> {
  const line = port.view().cart.find((l) => l.lineId === lineId);
  if (!line) return { success: false, error: '장바구니에 없는 항목입니다.' };
  const target: LineTarget = { itemId: line.itemId, isSet: line.isSet, sideId: line.sideId, drinkId: line.drinkId, optionIds: line.optionIds, quantity: line.quantity, ...patch };
  if (!target.isSet) {
    target.sideId = undefined;
    target.drinkId = undefined;
  }
  const invalid = validateTarget(port, target);
  if (invalid) return { success: false, error: invalid };
  const removed = await removeLine(port, lineId, signal);
  if (!removed.success) return removed;
  return addLine(port, target, signal, { askDrink: false });
}

export async function cancelDraft(port: KioskPort, signal: AbortSignal): Promise<DriveResult> {
  for (let step = 0; step < 8; step++) {
    throwIfAborted(signal);
    const v = port.view();
    if (!v.draft && v.screen === 'menu') return { success: true };
    if (!v.draft && !['set', 'side', 'drink', 'options'].includes(v.screen)) return { success: true };
    const r = await port.press('nav-back', signal);
    if (!r.ok) return { success: false, error: r.error };
  }
  return { success: !port.view().draft };
}

export async function selectDraftOption(port: KioskPort, kind: 'set' | 'single' | 'side' | 'drink' | 'option' | 'done', id: string | undefined, signal: AbortSignal): Promise<DriveResult> {
  const order = ['set', 'side', 'drink', 'options'];
  const targetScreen = kind === 'set' || kind === 'single' ? 'set' : kind === 'side' ? 'side' : kind === 'drink' ? 'drink' : 'options';
  for (let step = 0; step < 6; step++) {
    throwIfAborted(signal);
    const v = port.view();
    if (!v.draft) return { success: false, error: '선택 중인 메뉴가 없습니다.' };
    if (v.screen === targetScreen) break;
    if (order.indexOf(v.screen) > order.indexOf(targetScreen)) {
      const back = await port.press('nav-back', signal);
      if (!back.ok) return { success: false, error: back.error };
    } else return { success: false, error: `아직 ${targetScreen} 단계가 아닙니다. 현재 화면: ${v.screen}` };
  }
  const actionId =
    kind === 'set' ? 'choice-set' : kind === 'single' ? 'choice-single' : kind === 'done' ? 'options-done' : `${kind}-${id}`;
  if (kind === 'side' || kind === 'drink') {
    const sub = findItem(port.view().menu, id ?? '');
    if (!sub || sub.category !== kind) return { success: false, error: `존재하지 않는 항목입니다: ${id}` };
    if (sub.soldOut) return { success: false, error: `${sub.name}은(는) 품절입니다.` };
  }
  const r = kind === 'done' ? await pressAny(port, ['options-done', 'add-to-cart'], signal) : await port.press(actionId, signal);
  return { success: r.ok, error: r.error };
}

export async function requestConfirmation(port: KioskPort, signal: AbortSignal): Promise<DriveResult> {
  for (let step = 0; step < 6; step++) {
    throwIfAborted(signal);
    const v = port.view();
    if (v.screen === 'confirm') return { success: true };
    if (v.draft) return { success: false, error: '아직 선택을 마치지 않은 메뉴가 있습니다.' };
    if (v.cart.length === 0) return { success: false, error: '장바구니가 비어 있습니다.' };
    const r = await pressAny(port, ['order-button', 'cart-open'], signal);
    if (!r.ok) return { success: false, error: r.error };
  }
  return { success: port.view().screen === 'confirm' };
}
