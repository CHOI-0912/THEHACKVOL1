// test용 모의 키오스크. 계약(docs/CONTRACT.md)의 주문 흐름과 data-action-id 규칙을 DOM 없이 재현한다.
import { cartTotal, linePrice } from '../../shared/pricing';
import type { CartLine, Draft, KioskSnapshot, MenuItem, Screen } from '../../shared/types';
import { AbortedError, type KioskPort, type KioskView } from '../../src/assistant/types';

const item = (p: Partial<MenuItem> & { id: string; name: string; category: string; price: number }): MenuItem => ({
  storeId: 'test', image: '', description: '', ingredients: [], allergens: [], spicyLevel: 0, softness: 2, setAvailable: false,
  setPriceDelta: 0, options: [], soldOut: false, recommended: false, ...p,
});

export const MENU: MenuItem[] = [
  item({ id: 'bulgogi-burger', name: '불고기버거', category: 'burger', price: 4500, setAvailable: true, setPriceDelta: 2500, ingredients: ['소고기 패티', '양상추'], allergens: ['대두', '밀'], options: [{ id: 'no-onion', name: '양파 빼기', priceDelta: 0 }], recommended: true }),
  item({ id: 'chicken-burger', name: '치킨버거', category: 'burger', price: 5000, setAvailable: true, setPriceDelta: 2500, ingredients: ['닭고기 패티'] }),
  item({ id: 'spicy-burger', name: '매콤버거', category: 'burger', price: 5500, setAvailable: true, setPriceDelta: 2500, spicyLevel: 2, ingredients: ['소고기 패티'] }),
  item({ id: 'egg-burger', name: '에그버거', category: 'burger', price: 3900, setAvailable: true, setPriceDelta: 2500, softness: 3, ingredients: ['계란'] }),
  item({ id: 'shrimp-burger', name: '새우버거', category: 'burger', price: 5200, setAvailable: true, setPriceDelta: 2500, soldOut: true, ingredients: ['새우'] }),
  item({ id: 'nuggets', name: '치킨너겟', category: 'chicken', price: 3000, ingredients: ['닭고기'] }),
  item({ id: 'fries', name: '감자튀김', category: 'side', price: 2000, isDefaultSetSide: true, setUpcharge: 0 }),
  item({ id: 'cheese-sticks', name: '치즈스틱', category: 'side', price: 2500, setUpcharge: 500 }),
  item({ id: 'cola', name: '콜라', category: 'drink', price: 1800, isDefaultSetDrink: true, setUpcharge: 0 }),
  item({ id: 'cider', name: '사이다', category: 'drink', price: 1800, setUpcharge: 0 }),
];

export class FakeKiosk implements KioskPort {
  screen: Screen = 'menu';
  revision = 1;
  category = 'burger';
  draft: Draft | null = null;
  cart: CartLine[] = [];
  history: Screen[] = [];
  helpMode = true;
  pressed: string[] = [];
  diningMode: 'takeOut' | 'eatIn' = 'takeOut';
  diningChosen = false;
  payMethod: string | null = null;
  paid = false;
  private seq = 0;

  constructor(public menu: MenuItem[] = MENU, private pressDelayMs = 0) {}

  view(): KioskView {
    return { screen: this.screen, revision: this.revision, category: this.category, diningMode: this.diningMode, draft: this.draft, cart: this.cart, menu: this.menu, history: this.history, helpMode: this.helpMode };
  }

  snapshot(): KioskSnapshot {
    const name = (id: string) => this.menu.find((m) => m.id === id)?.name ?? id;
    return {
      screen: this.screen, revision: this.revision, category: this.category, diningMode: this.diningMode, diningChosen: this.diningChosen,
      visibleItems: this.menu.filter((m) => m.category === this.category).map((m, i) => ({ id: m.id, name: m.name, position: i + 1, price: m.price, soldOut: m.soldOut })),
      selectedItem: this.draft ? { ...this.draft, name: name(this.draft.itemId) } : null,
      cart: this.cart.map((l) => ({ ...l, name: name(l.itemId), linePrice: linePrice(l, this.menu) })),
      totalPrice: cartTotal(this.cart, this.menu), previousScreens: this.history, availableActions: this.actions(), helpMode: this.helpMode,
    };
  }

  private actions(): string[] {
    const d = this.draft;
    const ids = ['nav-back', 'nav-home'];
    const cartIds = this.cart.flatMap((l) => ['plus', 'minus', 'remove'].map((k) => `cart-line-${l.lineId}-${k}`));
    switch (this.screen) {
      case 'start': return ['start-order'];
      case 'menu':
        return [...ids, 'cart-open', ...(this.cart.length ? ['order-button'] : []), ...cartIds,
          ...['burger', 'chicken', 'side', 'drink'].map((c) => `category-${c}`),
          ...this.menu.filter((m) => m.category === this.category && !m.soldOut).map((m) => `item-${m.id}`)];
      case 'set': return [...ids, 'choice-single', 'choice-set'];
      case 'side': return [...ids, ...this.menu.filter((m) => m.category === 'side' && !m.soldOut).map((m) => `side-${m.id}`)];
      case 'drink': return [...ids, ...this.menu.filter((m) => m.category === 'drink' && !m.soldOut).map((m) => `drink-${m.id}`)];
      case 'options': return [...ids, 'draft-qty-plus', 'draft-qty-minus', 'options-done', ...(this.menu.find((m) => m.id === d?.itemId)?.options ?? []).map((o) => `option-${o.id}`)];
      case 'cart': return [...ids, ...cartIds, ...(this.cart.length ? ['order-button'] : [])];
      case 'confirm': return [...ids, 'mode-takeOut', 'mode-eatIn', 'confirm-edit', ...(this.diningChosen ? ['confirm-yes'] : [])];
      case 'payMethod': return [...ids, 'pay-card', 'pay-check', 'pay-easy', 'pay-cash'];
      case 'payment': return ['pay-test-complete', 'virtual-fail', 'virtual-cancel'];
      default: return [];
    }
  }

  has(actionId: string) {
    return this.actions().includes(actionId);
  }

  private go(screen: Screen) {
    this.history.push(this.screen);
    this.screen = screen;
  }

  private commit() {
    const d = this.draft!;
    const config = { itemId: d.itemId, isSet: !!d.isSet, sideId: d.sideId, drinkId: d.drinkId, optionIds: d.optionIds };
    const same = this.cart.find((l) => JSON.stringify({ ...l, lineId: 0, quantity: 0 }) === JSON.stringify({ lineId: 0, ...config, quantity: 0 }));
    if (same) same.quantity += d.quantity;
    else this.cart = [...this.cart, { lineId: `L${++this.seq}`, ...config, quantity: d.quantity }];
    this.draft = null;
    this.screen = 'menu';
    this.history = [];
  }

  endAssistance() {
    this.helpMode = false;
  }

  async press(actionId: string, signal: AbortSignal) {
    if (signal.aborted) throw new AbortedError();
    if (this.pressDelayMs) await new Promise((r) => setTimeout(r, this.pressDelayMs));
    if (signal.aborted) throw new AbortedError(); // 실제 Action Executor와 마찬가지로, 누르기 직전에 취소 여부를 다시 확인한다.
    if (!this.has(actionId)) return { ok: false, error: `화면에서 버튼을 찾지 못했습니다: ${actionId}` };
    this.pressed.push(actionId);
    this.apply(actionId);
    this.revision++;
    return { ok: true };
  }

  // 사용자가 직접 터치한 경우
  touch(actionId: string) {
    if (!this.has(actionId)) throw new Error(`no button ${actionId}`);
    this.apply(actionId);
    this.revision++;
  }

  private apply(id: string) {
    const d = this.draft;
    const m = (itemId: string) => this.menu.find((x) => x.id === itemId)!;
    if (id === 'start-order') this.go('menu');
    else if (id.startsWith('mode-')) {
      this.diningMode = id === 'mode-eatIn' ? 'eatIn' : 'takeOut';
      this.diningChosen = true;
    } else if (id === 'pay-test-complete') this.paid = true;
    else if (id.startsWith('pay-')) {
      this.payMethod = id.slice(4);
      this.go(this.payMethod === 'cash' ? 'done' : 'payment'); // 현금은 주문번호만 발급하고 결제하지 않는다
    }
    else if (id.startsWith('category-')) this.category = id.slice(9);
    else if (id.startsWith('item-')) {
      const it = m(id.slice(5));
      this.draft = { itemId: it.id, isSet: it.setAvailable ? null : false, optionIds: [], quantity: 1 };
      if (it.setAvailable) this.go('set');
      else if (it.options.length) this.go('options');
      else this.commit();
    } else if (id === 'choice-set') {
      d!.isSet = true;
      this.go('side');
    } else if (id === 'choice-single') {
      d!.isSet = false;
      if (m(d!.itemId).options.length) this.go('options');
      else this.commit();
    } else if (id.startsWith('side-')) {
      d!.sideId = id.slice(5);
      this.go('drink');
    } else if (id.startsWith('drink-')) {
      d!.drinkId = id.slice(6);
      this.go('options');
    } else if (id.startsWith('option-')) {
      const o = id.slice(7);
      d!.optionIds = d!.optionIds.includes(o) ? d!.optionIds.filter((x) => x !== o) : [...d!.optionIds, o];
    } else if (id === 'draft-qty-plus') d!.quantity++;
    else if (id === 'draft-qty-minus') d!.quantity = Math.max(1, d!.quantity - 1);
    else if (id === 'options-done') this.commit();
    else if (id.startsWith('cart-line-')) {
      const [, lineId, kind] = id.match(/^cart-line-(.+)-(plus|minus|remove)$/)!;
      const line = this.cart.find((l) => l.lineId === lineId)!;
      if (kind === 'plus') line.quantity++;
      else if (kind === 'minus' && line.quantity > 1) line.quantity--;
      else this.cart = this.cart.filter((l) => l.lineId !== lineId);
    } else if (id === 'cart-open') this.go('cart');
    else if (id === 'order-button') this.go('confirm');
    else if (id === 'confirm-yes') this.go('payMethod');
    else if (id === 'confirm-edit') this.screen = 'cart';
    else if (id === 'nav-back') {
      const prev = this.history.pop() ?? 'menu';
      if (prev === 'menu') this.draft = null;
      this.screen = prev;
    } else if (id === 'nav-home') {
      this.screen = 'start';
      this.cart = [];
      this.draft = null;
      this.history = [];
    }
  }
}
