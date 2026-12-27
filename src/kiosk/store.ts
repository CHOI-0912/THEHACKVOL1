import { create } from 'zustand';
import type {
  CartLine,
  Category,
  DiningMode,
  Draft,
  KioskSnapshot,
  MenuItem,
  Order,
  PayMethod,
  PaymentStatus,
  Screen,
  StoreSettings,
} from '@shared/types';
import { cartTotal, linePrice } from '@shared/pricing';
import { DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_MENU } from '@shared/menu-seed';
import { currentSource } from './inputSource';
import { configureEvents, flushEvents, logEvent } from './events';

export interface ActionResult {
  success: boolean;
  error?: string;
  screen: Screen;
  revision: number;
}

export type LinePatch = Partial<Pick<CartLine, 'isSet' | 'sideId' | 'drinkId' | 'optionIds' | 'quantity'>>;

const MAX_QUANTITY = 20;

export interface KioskState {
  storeId: string;
  menu: MenuItem[];
  categories: Category[];
  settings: StoreSettings;
  configSource: 'loading' | 'server' | 'seed'; // 'seed'는 서버에 연결하지 못해서 예시 데이터로 동작하는 상태
  screen: Screen;
  history: Screen[];
  diningMode: DiningMode | null;
  diningChosen: boolean; // 주문 확인 화면에서 포장 또는 매장 식사를 직접 선택했는지 여부
  category: string;
  draft: Draft | null;
  cart: CartLine[];
  helpMode: boolean;
  revision: number;
  sessionId: string;
  sessionStartedAt: number | null;
  payMethod: PayMethod | null;
  paymentStatus: PaymentStatus;
  paymentMessage: string | null;
  orderId: string | null;
  orderNumber: number | null;
  aiUsed: boolean;
  notice: string | null; // 화면에 잠시 표시하는 안내 문구 (예: 품절)

  load: (storeId: string) => Promise<void>;
  start: (mode: DiningMode) => ActionResult;
  selectCategory: (id: string) => ActionResult;
  selectItem: (itemId: string) => ActionResult;
  chooseSet: (isSet: boolean) => ActionResult;
  selectSide: (id: string) => ActionResult;
  selectDrink: (id: string) => ActionResult;
  toggleOption: (optionId: string) => ActionResult;
  finishOptions: () => ActionResult;
  setDraftQuantity: (n: number) => ActionResult;
  addDraftToCart: () => ActionResult;
  removeLine: (lineId: string) => ActionResult;
  setLineQuantity: (lineId: string, n: number) => ActionResult;
  updateLine: (lineId: string, patch: LinePatch) => ActionResult;
  goBack: () => ActionResult;
  goHome: () => ActionResult;
  openCart: () => ActionResult;
  requestConfirmation: () => ActionResult;
  confirmOrder: () => ActionResult;
  editOrder: () => ActionResult;
  setDiningMode: (mode: DiningMode) => ActionResult;
  choosePayMethod: (m: PayMethod) => ActionResult;
  setHelpMode: (on: boolean) => ActionResult;
  resetSession: () => ActionResult;
  getSnapshot: () => KioskSnapshot;
  // 결제 (AI에게는 권한이 없으며, 결제 화면에서 사용자가 직접 누른 경우에만 호출한다)
  ensureOrder: () => Promise<boolean>;
  reportPayment: (result: 'approved' | 'failed' | 'cancelled') => Promise<void>;
  retryPayment: () => void;
  clearNotice: () => void;
}

function newId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function sameConfig(a: Omit<CartLine, 'lineId' | 'quantity'>, b: Omit<CartLine, 'lineId' | 'quantity'>) {
  return (
    a.itemId === b.itemId &&
    a.isSet === b.isSet &&
    (a.sideId ?? '') === (b.sideId ?? '') &&
    (a.drinkId ?? '') === (b.drinkId ?? '') &&
    [...a.optionIds].sort().join(',') === [...b.optionIds].sort().join(',')
  );
}

let orderInFlight: Promise<boolean> | null = null;
// 방금 등록한 주문. 결제 요청에 함께 보내서, serverless 배포처럼 요청마다 서버 instance가 달라지는 환경에서도 주문을 찾을 수 있게 한다.
let lastOrder: Order | null = null;
let noticeTimer: ReturnType<typeof setTimeout> | null = null;

export const useKiosk = create<KioskState>((set, get) => {
  const result = (success: boolean, error?: string): ActionResult => {
    const s = get();
    return { success, error, screen: s.screen, revision: s.revision };
  };

  const fail = (error: string): ActionResult => {
    set({ notice: error });
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => set({ notice: null }), 3000);
    return result(false, error);
  };

  // 상태를 변경하고 revision을 1 증가시킨다. 화면이 바뀌면 이전 화면을 history에 기록한다.
  const commit = (patch: Partial<KioskState>, nextScreen?: Screen): ActionResult => {
    const s = get();
    const next: Partial<KioskState> = { ...patch, revision: s.revision + 1 };
    const screenChanged = nextScreen !== undefined && nextScreen !== s.screen;
    if (screenChanged) {
      next.screen = nextScreen;
      if (!('history' in patch)) next.history = [...s.history, s.screen];
    }
    if (currentSource() === 'ai') next.aiUsed = true;
    if ('cart' in patch) next.orderId = null; // 장바구니가 바뀌면 이전에 등록한 주문을 재사용하지 않는다
    set(next);
    if (screenChanged) logEvent('screen_view', { screen: nextScreen });
    if ('cart' in patch) {
      const now = get();
      logEvent('cart_updated', { lines: now.cart.length, total: cartTotal(now.cart, now.menu) });
    }
    return result(true);
  };

  const findItem = (id: string) => get().menu.find((m) => m.id === id);

  const checkOrderable = (id: string, category?: string): string | null => {
    const item = findItem(id);
    if (!item) return '존재하지 않는 메뉴입니다.';
    if (category && item.category !== category) return '이 단계에서 선택할 수 없는 메뉴입니다.';
    if (item.soldOut) return `${item.name}은(는) 품절되었습니다.`;
    return null;
  };

  const startServerSession = async (storeId: string) => {
    try {
      const res = await fetch(`/api/stores/${storeId}/sessions`, { method: 'POST' });
      if (!res.ok) return;
      const body = (await res.json()) as { sessionId?: string };
      // 사용자가 이미 주문을 시작했다면 세션 ID를 바꾸지 않는다.
      if (body.sessionId && get().screen === 'start' && get().sessionStartedAt === null) {
        set({ sessionId: body.sessionId });
        configureEvents({ sessionId: body.sessionId });
      }
    } catch {
      // 서버에 연결할 수 없으면 브라우저에서 만든 세션 ID를 그대로 사용한다.
    }
  };

  const fetchConfig = async (storeId: string) => {
    try {
      const res = await fetch(`/api/stores/${storeId}/kiosk-config`);
      if (!res.ok) throw new Error(String(res.status));
      const body = (await res.json()) as { menu: MenuItem[]; categories: Category[]; settings: StoreSettings };
      if (get().storeId !== storeId) return;
      set({
        menu: body.menu,
        categories: [...body.categories].sort((a, b) => a.sortOrder - b.sortOrder),
        settings: { ...DEFAULT_SETTINGS, ...body.settings },
        configSource: 'server',
      });
    } catch {
      if (get().storeId !== storeId) return;
      if (get().configSource !== 'server') {
        set({ menu: SEED_MENU, categories: SEED_CATEGORIES, settings: { ...DEFAULT_SETTINGS, storeId }, configSource: 'seed' });
      }
    }
  };

  const freshSession = () => ({
    screen: 'start' as Screen,
    history: [] as Screen[],
    diningMode: null,
    diningChosen: false,
    category: 'recommend',
    draft: null,
    cart: [] as CartLine[],
    helpMode: false,
    sessionId: newId(),
    sessionStartedAt: null,
    payMethod: null,
    paymentStatus: 'idle' as PaymentStatus,
    paymentMessage: null,
    orderId: null,
    orderNumber: null,
    aiUsed: false,
    notice: null,
  });

  const addToCart = (draft: Draft): ActionResult => {
    const s = get();
    const config = {
      itemId: draft.itemId,
      isSet: draft.isSet === true,
      sideId: draft.isSet ? draft.sideId : undefined,
      drinkId: draft.isSet ? draft.drinkId : undefined,
      optionIds: draft.optionIds,
    };
    const existing = s.cart.find((line) => sameConfig(line, config));
    const cart = existing
      ? s.cart.map((line) =>
          line === existing ? { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity + draft.quantity) } : line,
        )
      : [...s.cart, { ...config, lineId: newId().slice(0, 8), quantity: draft.quantity }];
    return commit({ cart, draft: null, history: ['start'] }, 'menu');
  };

  // 단품/세트 → 사이드 → 음료 → 옵션 순서에서 다음 단계로 이동한다.
  const advanceDraft = (draft: Draft): ActionResult => {
    const item = findItem(draft.itemId)!;
    if (draft.isSet === null && item.setAvailable) return commit({ draft }, 'set');
    const normalized = { ...draft, isSet: draft.isSet === true };
    if (normalized.isSet && !normalized.sideId) return commit({ draft: normalized }, 'side');
    if (normalized.isSet && !normalized.drinkId) return commit({ draft: normalized }, 'drink');
    if (item.options.length > 0) return commit({ draft: normalized }, 'options');
    return addToCart(normalized);
  };

  return {
    storeId: '',
    menu: SEED_MENU,
    categories: SEED_CATEGORIES,
    settings: DEFAULT_SETTINGS,
    configSource: 'loading',
    revision: 0,
    ...freshSession(),

    load: async (storeId) => {
      if (get().storeId !== storeId) {
        set({ storeId, configSource: 'loading', ...freshSession() });
        configureEvents({ storeId, sessionId: get().sessionId, getScreen: () => get().screen });
        void startServerSession(storeId);
      }
      await fetchConfig(storeId);
    },

    start: (mode) => {
      const s = get();
      if (s.screen !== 'start') return fail('이미 주문이 진행되고 있습니다.');
      const res = commit({ diningMode: mode, sessionStartedAt: Date.now(), category: 'recommend' }, 'menu');
      logEvent('session_start', { diningMode: mode });
      return res;
    },

    selectCategory: (id) => {
      const s = get();
      if (!s.categories.some((c) => c.id === id)) return fail('존재하지 않는 카테고리입니다.');
      if (s.screen === 'start') return fail('먼저 매장에서 먹기 또는 포장하기를 선택해 주세요.');
      if (['payMethod', 'payment', 'done'].includes(s.screen)) return fail('결제 단계에서는 메뉴를 변경할 수 없습니다.');
      if (s.screen === 'menu') return commit({ category: id });
      return commit({ category: id, draft: null, history: ['start'] }, 'menu');
    },

    selectItem: (itemId) => {
      const s = get();
      if (s.screen !== 'menu') return fail('메뉴 화면에서만 메뉴를 선택할 수 있습니다.');
      const error = checkOrderable(itemId);
      if (error) return fail(error);
      return advanceDraft({ itemId, isSet: null, optionIds: [], quantity: 1 });
    },

    chooseSet: (isSet) => {
      const { draft } = get();
      if (!draft) return fail('선택된 메뉴가 없습니다.');
      const item = findItem(draft.itemId)!;
      if (isSet && !item.setAvailable) return fail('세트로 주문할 수 없는 메뉴입니다.');
      return advanceDraft({ ...draft, isSet, sideId: isSet ? draft.sideId : undefined, drinkId: isSet ? draft.drinkId : undefined });
    },

    selectSide: (id) => {
      const { draft } = get();
      if (!draft || !draft.isSet) return fail('세트를 먼저 선택해 주세요.');
      const error = checkOrderable(id, 'side');
      if (error) return fail(error);
      return advanceDraft({ ...draft, sideId: id });
    },

    selectDrink: (id) => {
      const { draft } = get();
      if (!draft || !draft.isSet) return fail('세트를 먼저 선택해 주세요.');
      const error = checkOrderable(id, 'drink');
      if (error) return fail(error);
      if (!draft.sideId) return fail('사이드를 먼저 선택해 주세요.');
      return advanceDraft({ ...draft, drinkId: id });
    },

    toggleOption: (optionId) => {
      const { draft } = get();
      if (!draft) return fail('선택된 메뉴가 없습니다.');
      const item = findItem(draft.itemId)!;
      if (!item.options.some((o) => o.id === optionId)) return fail('선택할 수 없는 옵션입니다.');
      const optionIds = draft.optionIds.includes(optionId)
        ? draft.optionIds.filter((id) => id !== optionId)
        : [...draft.optionIds, optionId];
      return commit({ draft: { ...draft, optionIds } });
    },

    finishOptions: () => get().addDraftToCart(),

    setDraftQuantity: (n) => {
      const { draft } = get();
      if (!draft) return fail('선택된 메뉴가 없습니다.');
      if (!Number.isInteger(n) || n < 1 || n > MAX_QUANTITY) return fail(`수량은 1개부터 ${MAX_QUANTITY}개까지 선택할 수 있습니다.`);
      return commit({ draft: { ...draft, quantity: n } });
    },

    addDraftToCart: () => {
      const { draft } = get();
      if (!draft) return fail('선택된 메뉴가 없습니다.');
      const item = findItem(draft.itemId);
      if (!item || item.soldOut) return fail('주문할 수 없는 메뉴입니다.');
      if (draft.isSet === null && item.setAvailable) return fail('단품 또는 세트를 먼저 선택해 주세요.');
      if (draft.isSet && (!draft.sideId || !draft.drinkId)) return fail('사이드와 음료를 먼저 선택해 주세요.');
      return addToCart(draft);
    },

    removeLine: (lineId) => {
      const s = get();
      if (!s.cart.some((line) => line.lineId === lineId)) return fail('장바구니에 없는 항목입니다.');
      return commit({ cart: s.cart.filter((line) => line.lineId !== lineId) });
    },

    setLineQuantity: (lineId, n) => {
      const s = get();
      if (!s.cart.some((line) => line.lineId === lineId)) return fail('장바구니에 없는 항목입니다.');
      if (!Number.isInteger(n) || n > MAX_QUANTITY) return fail(`수량은 ${MAX_QUANTITY}개까지 선택할 수 있습니다.`);
      if (n <= 0) return get().removeLine(lineId);
      return commit({ cart: s.cart.map((line) => (line.lineId === lineId ? { ...line, quantity: n } : line)) });
    },

    updateLine: (lineId, patch) => {
      const s = get();
      const line = s.cart.find((l) => l.lineId === lineId);
      if (!line) return fail('장바구니에 없는 항목입니다.');
      const item = findItem(line.itemId)!;
      const next: CartLine = { ...line, ...patch };
      if (next.isSet) {
        if (!item.setAvailable) return fail('세트로 주문할 수 없는 메뉴입니다.');
        next.sideId ??= s.menu.find((m) => m.isDefaultSetSide && !m.soldOut)?.id;
        next.drinkId ??= s.menu.find((m) => m.isDefaultSetDrink && !m.soldOut)?.id;
        const error =
          (next.sideId ? checkOrderable(next.sideId, 'side') : '사이드를 선택해 주세요.') ??
          (next.drinkId ? checkOrderable(next.drinkId, 'drink') : '음료를 선택해 주세요.');
        if (error) return fail(error);
      } else {
        next.sideId = undefined;
        next.drinkId = undefined;
      }
      if (next.optionIds.some((id) => !item.options.some((o) => o.id === id))) return fail('선택할 수 없는 옵션입니다.');
      if (!Number.isInteger(next.quantity) || next.quantity < 1 || next.quantity > MAX_QUANTITY) return fail('수량이 올바르지 않습니다.');
      return commit({ cart: s.cart.map((l) => (l.lineId === lineId ? next : l)) });
    },

    goBack: () => {
      const s = get();
      if (s.screen === 'done') return fail('주문이 이미 완료되었습니다.');
      if (s.paymentStatus === 'processing') return fail('결제가 진행되고 있습니다.');
      const prev = s.history[s.history.length - 1];
      if (!prev) return fail('이전 화면이 없습니다.');
      const patch: Partial<KioskState> = { history: s.history.slice(0, -1) };
      if (prev === 'menu' || prev === 'start') patch.draft = null;
      if (s.screen === 'payment') {
        patch.paymentStatus = 'idle';
        patch.paymentMessage = null;
      }
      return commit(patch, prev);
    },

    goHome: () => get().resetSession(),

    openCart: () => {
      const s = get();
      if (s.screen === 'start') return fail('먼저 매장에서 먹기 또는 포장하기를 선택해 주세요.');
      if (['payment', 'done'].includes(s.screen)) return fail('결제 단계에서는 장바구니를 열 수 없습니다.');
      return commit({ draft: null, history: ['start', 'menu'] }, 'cart');
    },

    requestConfirmation: () => {
      const s = get();
      if (s.cart.length === 0) return fail('장바구니가 비어 있습니다. 메뉴를 먼저 골라 주세요.');
      if (['payment', 'done'].includes(s.screen)) return fail('이미 결제 단계입니다.');
      return commit({ draft: null }, 'confirm');
    },

    confirmOrder: () => {
      const s = get();
      if (s.screen !== 'confirm') return fail('주문 확인 화면에서만 확정할 수 있습니다.');
      if (s.cart.length === 0) return fail('장바구니가 비어 있습니다.');
      if (!s.diningChosen) return fail('포장인지 매장에서 드실지 먼저 선택해 주세요.');
      logEvent('order_confirmed', { total: cartTotal(s.cart, s.menu) });
      return commit({}, 'payMethod');
    },

    editOrder: () => commit({ history: ['start', 'menu'] }, 'cart'),

    // 포장과 매장 식사는 결제 전의 주문 확인 화면에서 결정한다.
    setDiningMode: (mode) => {
      const s = get();
      if (s.screen !== 'confirm') return fail('주문 확인 화면에서만 선택할 수 있습니다.');
      if (mode !== 'takeOut' && mode !== 'eatIn') return fail('포장 또는 매장 식사만 선택할 수 있습니다.');
      return commit({ diningMode: mode, diningChosen: true, orderId: null });
    },

    choosePayMethod: (m) => {
      const s = get();
      if (s.screen !== 'payMethod') return fail('결제 수단 화면에서만 선택할 수 있습니다.');
      if (!['card', 'check', 'easy', 'cash'].includes(m)) return fail('등록되지 않은 결제 수단입니다.');
      if (s.paymentStatus === 'processing') return fail('주문을 처리하고 있습니다.');
      if (m === 'cash') {
        // 키오스크는 현금을 받을 수 없다. 주문번호만 발급하고, 결제는 승인되지 않은 상태(pending)로 서버에 기록한다.
        logEvent('payment_started', { payMethod: m });
        const res = commit({ payMethod: m, paymentStatus: 'processing', paymentMessage: null, notice: null });
        void (async () => {
          try {
            if (!(await get().ensureOrder())) throw new Error('order');
            const r = await fetch(`/api/stores/${s.storeId}/orders/${get().orderId}/payment`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ payMethod: 'cash', result: 'pending', order: lastOrder }),
            });
            if (!r.ok) throw new Error(String(r.status));
            const order = (await r.json()) as Order;
            if (get().screen !== 'payMethod' || get().payMethod !== 'cash') return;
            set({ paymentStatus: 'waiting', orderNumber: order.orderNumber });
            commit({ history: [] }, 'done');
          } catch {
            set({ paymentStatus: 'idle', paymentMessage: null, payMethod: null, notice: '주문을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
          }
        })();
        return res;
      }
      logEvent('payment_started', { payMethod: m });
      return commit({ payMethod: m, paymentStatus: 'waiting', paymentMessage: null }, 'payment');
    },

    setHelpMode: (on) => {
      const s = get();
      if (s.helpMode === on) return result(true);
      return commit(on ? { helpMode: true, aiUsed: true } : { helpMode: false });
    },

    resetSession: () => {
      const s = get();
      if (s.sessionStartedAt !== null) {
        if (s.screen !== 'done') logEvent('order_abandoned', { screen: s.screen, cartLines: s.cart.length });
        logEvent('session_end', {
          durationSec: Math.round((Date.now() - s.sessionStartedAt) / 1000),
          completed: s.screen === 'done',
        });
      }
      void flushEvents();
      set({ ...freshSession(), revision: s.revision + 1 });
      configureEvents({ sessionId: get().sessionId });
      void startServerSession(s.storeId);
      void fetchConfig(s.storeId); // 관리자가 변경한 메뉴와 설정을 다음 주문부터 반영한다
      return result(true);
    },

    getSnapshot: () => {
      const s = get();
      const name = (id?: string) => s.menu.find((m) => m.id === id)?.name ?? '';
      const draftItem = s.draft ? findItem(s.draft.itemId) : undefined;
      let visible: KioskSnapshot['visibleItems'] = [];
      if (s.screen === 'menu') {
        visible = s.menu
          .filter((m) => (s.category === 'recommend' ? m.recommended : m.category === s.category))
          .map((m, i) => ({ id: m.id, name: m.name, position: i + 1, price: m.price, soldOut: m.soldOut }));
      } else if (s.screen === 'set' && draftItem) {
        visible = [
          { id: 'single', name: '단품', position: 1, priceDelta: 0 },
          { id: 'set', name: '세트', position: 2, priceDelta: draftItem.setPriceDelta },
        ];
      } else if (s.screen === 'side' || s.screen === 'drink') {
        visible = s.menu
          .filter((m) => m.category === s.screen)
          .map((m, i) => ({ id: m.id, name: m.name, position: i + 1, priceDelta: m.setUpcharge ?? 0, soldOut: m.soldOut }));
      } else if (s.screen === 'options' && draftItem) {
        visible = draftItem.options.map((o, i) => ({ id: o.id, name: o.name, position: i + 1, priceDelta: o.priceDelta }));
      }
      const availableActions =
        typeof document === 'undefined'
          ? []
          : Array.from(document.querySelectorAll<HTMLElement>('#kiosk-root [data-action-id]')).map((el) => el.dataset.actionId!);
      return {
        screen: s.screen,
        revision: s.revision,
        category: s.category,
        diningMode: s.diningMode,
        diningChosen: s.diningChosen,
        visibleItems: visible,
        selectedItem: s.draft ? { ...s.draft, name: name(s.draft.itemId) } : null,
        cart: s.cart.map((line) => ({ ...line, name: name(line.itemId), linePrice: linePrice(line, s.menu) })),
        totalPrice: cartTotal(s.cart, s.menu),
        previousScreens: s.history,
        availableActions,
        helpMode: s.helpMode,
      };
    },

    // 주문을 서버에 등록한다. 금액은 서버가 메뉴 데이터를 기준으로 다시 계산한다.
    ensureOrder: () => {
      if (get().orderId) return Promise.resolve(true);
      if (orderInFlight) return orderInFlight;
      orderInFlight = (async () => {
        const s = get();
        try {
          const res = await fetch(`/api/stores/${s.storeId}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sessionId: s.sessionId,
              diningMode: s.diningMode,
              cart: s.cart,
              aiUsed: s.aiUsed,
              durationSec: s.sessionStartedAt ? Math.round((Date.now() - s.sessionStartedAt) / 1000) : 0,
            }),
          });
          if (!res.ok) throw new Error(String(res.status));
          const order = (await res.json()) as Order;
          if (order.totalPrice !== cartTotal(s.cart, s.menu)) {
            set({ paymentStatus: 'failed', paymentMessage: '메뉴 가격이 변경되었습니다. 처음부터 다시 주문해 주세요.' });
            return false;
          }
          lastOrder = order;
          set({ orderId: order.id });
          return true;
        } catch {
          set({ paymentStatus: 'failed', paymentMessage: '주문을 서버에 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
          return false;
        } finally {
          orderInFlight = null;
        }
      })();
      return orderInFlight;
    },

    // 결제 결과를 서버에 기록한다. 서버가 승인된 주문을 응답한 경우에만 결제 성공으로 처리한다.
    reportPayment: async (outcome) => {
      const s = get();
      if (s.screen !== 'payment' || s.paymentStatus === 'processing') return;
      if (currentSource() === 'ai') return; // AI에게는 결제 권한이 없다
      set({ paymentStatus: 'processing', paymentMessage: null });
      if (!(await get().ensureOrder())) return;
      try {
        const res = await fetch(`/api/stores/${s.storeId}/orders/${get().orderId}/payment`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ payMethod: s.payMethod, result: outcome, order: lastOrder }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const order = (await res.json()) as Order;
        if (outcome === 'approved' && order.paymentStatus === 'approved') {
          logEvent('payment_completed', { result: 'approved', orderNumber: order.orderNumber, total: order.totalPrice });
          set({ paymentStatus: 'success', orderNumber: order.orderNumber });
          commit({ history: [] }, 'done');
        } else if (outcome === 'cancelled') {
          logEvent('payment_completed', { result: 'cancelled' });
          set({ paymentStatus: 'cancelled', paymentMessage: '결제가 취소되었습니다.', orderId: null });
        } else {
          logEvent('payment_completed', { result: 'failed' });
          set({ paymentStatus: 'failed', paymentMessage: '결제가 승인되지 않았습니다. 다시 시도해 주세요.' });
        }
      } catch {
        set({ paymentStatus: 'failed', paymentMessage: '결제 서버에 연결하지 못했습니다. 결제는 진행되지 않았습니다.' });
      }
    },

    retryPayment: () => set({ paymentStatus: 'waiting', paymentMessage: null }),
    clearNotice: () => set({ notice: null }),
  };
});
