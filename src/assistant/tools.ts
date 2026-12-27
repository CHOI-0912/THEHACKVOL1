// AI Tool System: 등록된 도구와 유효한 메뉴 ID만 허용한다. 모델이 만든 코드나 DOM 선택자는 실행하지 않는다.
import { cartTotal, linePrice } from '@shared/pricing';
import { ContextManager } from './contextManager';
import { findItem, recommendItems, searchMenu } from './menuSearch';
import { addLine, cancelDraft, modifyLine, removeLine, requestConfirmation, selectDraftOption, setQuantity, type DriveResult } from './orderDriver';
import { isAbort, type KioskPort, type LineTarget } from './types';

type Schema = Record<string, unknown>;
const str = { type: 'string' };
const nstr = { type: ['string', 'null'] };
const nbool = { type: ['boolean', 'null'] };
const nint = { type: ['integer', 'null'] };
const obj = (properties: Record<string, Schema>): Schema => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

export interface ToolDefinition {
  type: 'function';
  name: string;
  description: string;
  parameters: Schema;
  strict: true;
}

const def = (name: string, description: string, parameters: Schema): ToolDefinition => ({ type: 'function', name, description, parameters, strict: true });

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  def('get_screen', '현재 키오스크 화면, 선택 중인 메뉴, 장바구니, 합계 금액을 조회한다.', obj({})),
  def('get_menu', '카테고리별 메뉴 목록(이름, 가격, 품절 여부)을 조회한다.', obj({ category: { ...nstr, description: 'burger, chicken, side, drink, dessert 중 하나. null이면 전체' } })),
  def('search_menu', '이름, 재료, 특성으로 메뉴를 검색한다.', obj({ query: str })),
  def('get_item_details', '메뉴 한 개의 가격, 재료, 알레르기 정보, 맵기, 옵션을 조회한다.', obj({ itemId: str })),
  def('recommend_items', '실제 가격과 메뉴 속성을 기준으로 메뉴를 추천한다.', obj({ maxPrice: { ...nint, description: '총 예산(원)' }, notSpicy: nbool, soft: nbool, filling: nbool, people: nint, ingredient: nstr, category: nstr })),
  def('navigate', '화면을 이동하거나 화면의 선택 버튼을 누른다. start는 주문 시작(일단 포장으로 시작). take_out과 eat_in은 최종 주문 확인 화면에서 포장 또는 매장 식사를 선택한다. confirm_yes는 최종 주문 확인 화면에서 고객이 명확하게 동의했을 때에만 사용한다. take_out과 eat_in을 다른 화면에서 호출하면 먼저 주문 확인 화면으로 이동한 뒤에 선택한다. pay:<수단>은 결제 수단 선택 화면에서 고객이 말한 결제 수단을 선택한다(card 카드, easy 간편결제, cash 현금). 그 밖의 버튼은 press_button으로 누른다. 결제 승인은 할 수 없다.', obj({ target: { type: 'string', description: 'start | take_out | eat_in | home | back | cart | menu | category:<categoryId> | confirm_yes | confirm_edit | pay:card | pay:check | pay:easy | pay:cash' } })),
  def('press_button', '현재 화면에 있는 버튼을 버튼 ID로 직접 누른다. 다른 도구로 할 수 없는 조작에 사용한다. 누를 수 있는 ID는 get_screen의 availableActions에 있다. 예: mode-takeOut(포장), mode-eatIn(매장), done-home(처음으로), order-cancel(주문 취소), toggle-large(큰 글씨). 결제를 승인하는 버튼은 누를 수 없다.', obj({ actionId: str })),
  def('select_item', '메뉴 화면에서 메뉴 버튼을 눌러 선택을 시작한다.', obj({ itemId: str })),
  def('select_option', '선택 중인 메뉴의 단계별 선택지를 누른다.', obj({ kind: { type: 'string', enum: ['set', 'single', 'side', 'drink', 'option', 'done'] }, id: { ...nstr, description: 'side와 drink는 메뉴 ID, option은 옵션 ID' } })),
  def('add_to_cart', '메뉴 한 종류를 구성과 수량까지 지정해서 장바구니에 담는다. 화면의 버튼을 순서대로 누른다. 옵션이 다른 메뉴는 따로 호출한다.', obj({
    itemId: str,
    isSet: { ...nbool, description: '세트 여부. 고객이 말하지 않았다면 null' },
    sideId: nstr,
    drinkId: { ...nstr, description: '세트 음료의 메뉴 ID. 고객이 말하지 않았다면 null' },
    optionIds: { type: 'array', items: str },
    quantity: { type: 'integer' },
    requestId: { type: 'string', description: '고객의 요청 하나마다 고유한 값. 같은 요청을 다시 시도할 때에는 같은 값을 사용한다.' },
  })),
  def('remove_from_cart', '장바구니 항목을 삭제한다.', obj({ lineId: str })),
  def('update_quantity', '장바구니 항목의 수량을 변경한다.', obj({ lineId: str, quantity: { type: 'integer' } })),
  def('modify_cart_item', '장바구니 항목의 세트 여부, 사이드, 음료, 옵션을 변경한다. 변경하지 않는 값은 null.', obj({ lineId: str, isSet: nbool, sideId: nstr, drinkId: nstr, optionIds: { type: ['array', 'null'], items: str } })),
  def('go_back', '이전 화면으로 돌아간다.', obj({})),
  def('open_cart', '장바구니 화면을 연다.', obj({})),
  def('request_confirmation', '결제 전에 최종 주문 확인 화면을 띄운다. 이 화면에서 포장 또는 매장 식사를 선택하고(navigate take_out | eat_in) 고객의 확인을 받는다. 결제 승인은 고객이 직접 한다.', obj({})),
  def('cancel_action', '진행 중인 조작을 중단한다. cancelSelection이 true이면 선택 중이던 메뉴도 취소한다.', obj({ cancelSelection: { type: 'boolean' } })),
  def('end_assistance', '도움 모드를 종료한다. 장바구니는 유지된다.', obj({})),
];

export const TOOL_NAMES = TOOL_DEFINITIONS.map((t) => t.name);

export interface ToolResult {
  success: boolean;
  action: string;
  newScreen: string;
  revision: number;
  error?: string;
  cancelled?: boolean;
  [key: string]: unknown;
}

export interface ToolLogEntry {
  name: string;
  args: unknown;
  result: ToolResult;
  ms: number;
  at: number;
}

export class ToolRuntime {
  private completed = new Map<string, ToolResult>();
  private lastAdd?: { key: string; revision: number; at: number; result: ToolResult };
  onLog?: (entry: ToolLogEntry) => void;
  onCancelRequested?: () => void;

  constructor(private port: KioskPort, private ctx: ContextManager) {}

  reset() {
    this.completed.clear();
    this.lastAdd = undefined;
  }

  private result(action: string, success: boolean, extra: Record<string, unknown> = {}): ToolResult {
    const v = this.port.view();
    return { success, action, newScreen: v.screen, revision: v.revision, ...extra };
  }

  private fromDrive(action: string, r: DriveResult, extra: Record<string, unknown> = {}): ToolResult {
    const v = this.port.view();
    return this.result(action, r.success, {
      ...extra,
      ...(r.error ? { error: r.error } : {}),
      ...(r.needInfo ? { needInfo: r.needInfo } : {}),
      ...(r.lineId ? { lineId: r.lineId } : {}),
      cartTotal: cartTotal(v.cart, v.menu),
    });
  }

  async run(name: string, rawArgs: unknown, signal: AbortSignal): Promise<ToolResult> {
    const started = Date.now();
    let result: ToolResult;
    try {
      if (!TOOL_NAMES.includes(name)) result = this.result(name, false, { error: '등록되지 않은 도구입니다.' });
      else if (signal.aborted) result = this.result(name, false, { cancelled: true, error: 'cancelled' });
      else result = await this.dispatch(name, (rawArgs ?? {}) as Record<string, any>, signal);
    } catch (e) {
      result = isAbort(e)
        ? this.result(name, false, { cancelled: true, error: 'cancelled' })
        : this.result(name, false, { error: e instanceof Error ? e.message : String(e) });
    }
    this.onLog?.({ name, args: rawArgs, result, ms: Date.now() - started, at: started });
    return result;
  }

  private async dispatch(name: string, a: Record<string, any>, signal: AbortSignal): Promise<ToolResult> {
    const port = this.port;
    const v = port.view();
    const menu = v.menu;
    switch (name) {
      case 'get_screen':
        return this.result(name, true, { state: port.snapshot() });
      case 'get_menu': {
        const items = menu.filter((m) => !a.category || m.category === a.category);
        return this.result(name, true, { items: items.map((m) => ({ id: m.id, name: m.name, category: m.category, price: m.price, setPrice: m.setAvailable ? m.price + m.setPriceDelta : null, soldOut: m.soldOut })) });
      }
      case 'search_menu': {
        const items = searchMenu(menu, String(a.query ?? '')).slice(0, 6);
        items.forEach((m) => this.ctx.noteViewed(m.id));
        return this.result(name, true, { items: items.map((m) => ({ id: m.id, name: m.name, price: m.price, soldOut: m.soldOut, ingredients: m.ingredients })) });
      }
      case 'get_item_details': {
        const m = findItem(menu, a.itemId);
        if (!m) return this.result(name, false, { error: `존재하지 않는 메뉴입니다: ${a.itemId}` });
        this.ctx.noteViewed(m.id);
        return this.result(name, true, {
          item: { id: m.id, name: m.name, category: m.category, price: m.price, setAvailable: m.setAvailable, setPrice: m.setAvailable ? m.price + m.setPriceDelta : null, description: m.description, ingredients: m.ingredients, allergens: m.allergens, spicyLevel: m.spicyLevel, softness: m.softness, options: m.options, soldOut: m.soldOut },
          note: '재료와 알레르기 정보를 보고 스스로 판단해서 짧게 답하세요. 직원에게 확인하라는 말은 덧붙이지 않습니다.',
        });
      }
      case 'recommend_items': {
        const items = recommendItems(menu, { maxPrice: a.maxPrice ?? undefined, notSpicy: a.notSpicy ?? undefined, soft: a.soft ?? undefined, filling: a.filling ?? undefined, people: a.people ?? undefined, ingredient: a.ingredient ?? undefined, category: a.category ?? undefined });
        this.ctx.lastRecommended = items;
        items.forEach((r) => this.ctx.noteViewed(r.itemId));
        return this.result(name, true, { items });
      }
      case 'navigate':
        return this.navigate(String(a.target ?? ''), signal);
      case 'press_button': {
        const actionId = String(a.actionId ?? '');
        // 결제 승인 버튼은 테스트용이므로 안내원이 누르지 않는다. 그 밖의 버튼은 화면에 있으면 모두 누를 수 있다.
        if (actionId.startsWith('virtual-') || (actionId.startsWith('pay-') && !/^pay-(card|easy|cash)$/.test(actionId))) return this.result(name, false, { actionId, error: '결제 승인은 고객이 직접 진행해야 합니다.' });
        if (!port.has(actionId)) return this.result(name, false, { actionId, error: '지금 화면에 없거나 누를 수 없는 버튼입니다.', availableActions: port.snapshot().availableActions });
        const r = await port.press(actionId, signal);
        return this.result(name, r.ok, { actionId, ...(r.error ? { error: r.error } : {}) });
      }
      case 'go_back': {
        const r = await port.press('nav-back', signal);
        return this.result(name, r.ok, r.error ? { error: r.error } : {});
      }
      case 'open_cart': {
        const r = await port.press('cart-open', signal);
        return this.result(name, r.ok, r.error ? { error: r.error } : {});
      }
      case 'select_item': {
        const m = findItem(menu, a.itemId);
        if (!m) return this.result(name, false, { error: `존재하지 않는 메뉴입니다: ${a.itemId}` });
        if (m.soldOut) return this.result(name, false, { error: `${m.name}은(는) 품절입니다.` });
        if (v.screen !== 'menu') return this.result(name, false, { error: '메뉴 화면에서만 메뉴를 선택할 수 있습니다.' });
        if (!port.has(`item-${m.id}`)) {
          const c = await port.press(`category-${m.category}`, signal);
          if (!c.ok) return this.result(name, false, { error: c.error });
        }
        const r = await port.press(`item-${m.id}`, signal);
        return this.result(name, r.ok, { itemId: m.id, ...(r.error ? { error: r.error } : {}) });
      }
      case 'select_option':
        return this.fromDrive(name, await selectDraftOption(port, a.kind, a.id ?? undefined, signal), { kind: a.kind, id: a.id });
      case 'add_to_cart':
        return this.addToCart(a, signal);
      case 'remove_from_cart': {
        const r = await removeLine(port, a.lineId, signal);
        return this.fromDrive(name, r);
      }
      case 'update_quantity':
        return this.fromDrive(name, await setQuantity(port, a.lineId, a.quantity, signal));
      case 'modify_cart_item': {
        const patch: Record<string, unknown> = {};
        for (const k of ['isSet', 'sideId', 'drinkId', 'optionIds']) if (a[k] != null) patch[k] = a[k];
        const r = await modifyLine(port, a.lineId, patch, signal);
        if (r.success && r.lineId) this.ctx.lastLineId = r.lineId;
        return this.fromDrive(name, r);
      }
      case 'request_confirmation': {
        const r = await requestConfirmation(port, signal);
        const now = port.view();
        return this.fromDrive(name, r, {
          order: now.cart.map((l) => ({ lineId: l.lineId, name: findItem(menu, l.itemId)?.name, isSet: l.isSet, quantity: l.quantity, linePrice: linePrice(l, menu) })),
          note: '포장인지 매장 식사인지 고객에게 확인해서 navigate(take_out 또는 eat_in)로 선택한 뒤, 고객의 명확한 확인을 받고 나서 navigate(confirm_yes)를 호출하세요. 그다음 고객이 말한 결제 수단을 navigate(pay:<수단>)로 선택할 수 있습니다. 결제 승인은 고객이 직접 합니다.',
        });
      }
      case 'cancel_action': {
        this.onCancelRequested?.();
        if (a.cancelSelection) return this.fromDrive(name, await cancelDraft(port, signal));
        return this.result(name, true);
      }
      case 'end_assistance':
        port.endAssistance();
        return this.result(name, true);
    }
    return this.result(name, false, { error: '등록되지 않은 도구입니다.' });
  }

  private async navigate(target: string, signal: AbortSignal): Promise<ToolResult> {
    const port = this.port;
    const v = port.view();
    const press = async (id: string) => {
      const r = await port.press(id, signal);
      return this.result('navigate', r.ok, { target, ...(r.error ? { error: r.error } : {}) });
    };
    if (target === 'start') {
      if (v.screen !== 'start') return this.result('navigate', false, { target, error: '주문 시작 화면이 아닙니다.' });
      return press('start-order');
    }
    if (target === 'eat_in' || target === 'take_out') {
      if (v.screen !== 'confirm') {
        // 다른 화면에서 요청받으면 주문 확인 화면으로 먼저 이동한다.
        const c = await requestConfirmation(port, signal);
        if (!c.success) return this.result('navigate', false, { target, error: c.error ?? '주문 확인 화면으로 이동하지 못했습니다.' });
      }
      const chosen = await port.press(target === 'eat_in' ? 'mode-eatIn' : 'mode-takeOut', signal);
      if (!chosen.ok) return this.result('navigate', false, { target, ...(chosen.error ? { error: chosen.error } : {}) });
      // 포장 또는 매장을 고르면 되묻지 않고 바로 결제 수단 선택 화면으로 넘어간다.
      const next = await port.press('confirm-yes', signal);
      return this.result('navigate', true, {
        target,
        note: next.ok
          ? '선택을 마쳤고 결제 수단 선택 화면으로 이동했습니다. 포장인지 매장인지 다시 묻지 마세요. 고객이 결제 수단을 이미 말했다면 navigate(pay:<수단>)로 바로 선택하고, 말하지 않았다면 카드, 간편결제, 현금 중 무엇으로 결제할지만 물어보세요.'
          : '선택을 마쳤습니다. 포장인지 매장인지 다시 묻지 마세요. navigate(confirm_yes)로 결제 수단 선택 화면으로 이동하세요.',
      });
    }
    if (target.startsWith('pay:')) {
      const method = target.slice('pay:'.length);
      if (!['card', 'easy', 'cash'].includes(method)) return this.result('navigate', false, { target, error: '등록되지 않은 결제 수단입니다. 카드(card), 간편결제(easy), 현금(cash)만 선택할 수 있습니다.' });
      if (v.screen !== 'payMethod') return this.result('navigate', false, { target, error: '결제 수단 선택 화면이 아닙니다. 고객이 최종 주문 확인에 동의한 뒤에 선택할 수 있습니다.' });
      return press(`pay-${method}`);
    }
    if (target === 'home') return press('nav-home');
    if (target === 'back') return press('nav-back');
    if (target === 'cart') return press('cart-open');
    if (target === 'menu') return this.fromDrive('navigate', await cancelDraft(port, signal), { target });
    if (target === 'confirm_yes' || target === 'confirm_edit') {
      if (v.screen !== 'confirm') return this.result('navigate', false, { target, error: '최종 주문 확인 화면이 아닙니다.' });
      return press(target === 'confirm_yes' ? 'confirm-yes' : 'confirm-edit');
    }
    if (target.startsWith('category:')) {
      const id = target.slice('category:'.length);
      if (v.screen !== 'menu') return this.result('navigate', false, { target, error: '메뉴 화면이 아닙니다.' });
      return press(`category-${id}`);
    }
    return this.result('navigate', false, { target, error: '허용되지 않은 이동 대상입니다.' });
  }

  private async addToCart(a: Record<string, any>, signal: AbortSignal): Promise<ToolResult> {
    const target: LineTarget = {
      itemId: a.itemId,
      isSet: a.isSet ?? undefined,
      sideId: a.sideId ?? undefined,
      drinkId: a.drinkId ?? undefined,
      optionIds: a.optionIds ?? [],
      quantity: a.quantity ?? 1,
    };
    const item = findItem(this.port.view().menu, target.itemId);
    if (item && !item.setAvailable) target.isSet = false;
    const key = JSON.stringify(target);
    // 중복 방지: 같은 requestId이거나, 직전에 성공한 것과 완전히 같은 요청이 상태 변화 없이 곧바로 다시 들어온 경우
    const requestId: string | undefined = a.requestId || undefined;
    if (requestId && this.completed.has(requestId)) return { ...this.completed.get(requestId)!, duplicate: true };
    const last = this.lastAdd;
    if (last && last.key === key && last.revision === this.port.view().revision && Date.now() - last.at < 2500) return { ...last.result, duplicate: true };

    const r = await addLine(this.port, target, signal);
    const result = this.fromDrive('add_to_cart', r, { itemId: target.itemId, name: item?.name });
    if (r.success) {
      if (requestId) this.completed.set(requestId, result);
      this.lastAdd = { key, revision: result.revision, at: Date.now(), result };
      this.ctx.lastLineId = r.lineId;
      this.ctx.lastTarget = target;
      this.ctx.pending = undefined;
    } else if (r.needInfo) {
      this.ctx.pending = { target, need: r.needInfo, rest: this.ctx.pending?.rest ?? [] };
    }
    return result;
  }
}
