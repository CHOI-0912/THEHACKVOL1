// 데이터 접근 계층. DataStore interface 뒤에 데모 구현(memory + JSON 파일)과 Supabase 구현을 분리한다.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID, scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import type {
  Category,
  InteractionEvent,
  MenuItem,
  Order,
  PaymentMode,
  PlanId,
  Screen,
  StoreSettings,
} from '../shared/types';
import { DEMO_STORE_ID } from '../shared/types';
import type { SubscriptionPayment } from './api-types';

export interface UserRow {
  id: string;
  email: string;
  passwordHash: string;
  role: 'owner' | 'platform';
  createdAt: string;
}
export interface OrganizationRow {
  id: string;
  name: string;
  customerKey: string; // 결제 서비스에 전달하는 조직별 UUID
  createdAt: string;
  isDemoSeed?: boolean;
}
export interface StoreRow {
  id: string;
  organizationId: string;
  name: string;
  serviceActive: boolean;
  createdAt: string;
  isDemoSeed?: boolean;
}
export interface StoreMemberRow {
  storeId: string;
  userId: string;
  role: 'owner' | 'staff';
}
export interface KioskRow {
  id: string;
  storeId: string;
  name: string;
  lastSeenAt: string | null;
}
export interface KioskSessionRow {
  id: string;
  storeId: string;
  startedAt: string;
  isDemoSeed?: boolean;
}
export interface AiUsageRow {
  storeId: string;
  sessionId: string;
  seconds: number;
  estimatedCost: number;
  at: string;
  isDemoSeed?: boolean;
}
export interface SubscriptionRow {
  organizationId: string;
  planId: PlanId;
  status: 'active' | 'past_due' | 'cancelled' | 'none';
  nextBillingDate: string | null;
  cancelAtPeriodEnd: boolean;
  pendingPlanId: PlanId | null;
  lastFailureReason: string | null;
  failedAttempts: number;
  cancelledAt: string | null;
  provider?: 'groble'; // 그로블이 정기결제를 수행하는 구독
  lastEventAt?: string; // 마지막으로 반영한 webhook event의 발생 시각
}
export interface GrobleCheckoutRow {
  ref: string; // 결제창 link에 붙이는 추측하기 어려운 참조값
  organizationId: string;
  planId: PlanId;
  createdAt: string;
}
export interface BillingMethodRow {
  organizationId: string;
  provider: string;
  mode: PaymentMode;
  billingKey: string; // PG가 발급한 key. 카드번호 전체와 CVC는 저장하지 않는다
  customerKey: string;
  label: string;
  createdAt: string;
}
export interface WebhookEventRow {
  id: string;
  receivedAt: string;
  verified: boolean;
  payload: unknown;
}
export interface AuditLogRow {
  at: string;
  userId: string | null;
  action: string;
  target: string;
}
export interface ErrorLogRow {
  at: string;
  path: string;
  message: string;
}

export interface Db {
  users: UserRow[];
  organizations: OrganizationRow[];
  stores: StoreRow[];
  storeMembers: StoreMemberRow[];
  kiosks: KioskRow[];
  categories: Record<string, Category[]>; // storeId별
  menu: MenuItem[];
  settings: Record<string, StoreSettings>;
  orders: Order[];
  kioskSessions: KioskSessionRow[];
  events: InteractionEvent[];
  aiUsage: AiUsageRow[];
  subscriptions: SubscriptionRow[];
  billingMethods: BillingMethodRow[];
  subscriptionPayments: SubscriptionPayment[];
  webhookEvents: WebhookEventRow[];
  grobleCheckouts: GrobleCheckoutRow[];
  auditLogs: AuditLogRow[];
  errorLogs: ErrorLogRow[];
  tokens: Record<string, string>; // token → userId
}

export interface DataStore {
  kind: 'demo' | 'supabase';
  load(): Promise<Db>;
  save(db: Db): void; // 변경 사항을 보존한다(데모 구현은 debounce 후 JSON 파일에 기록)
}

// ---------- 비밀번호 hash ----------
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 32).toString('hex')}`;
}
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = scryptSync(password, salt, 32);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------- seed ----------
export const DEMO_OWNER_EMAIL = 'demo@onorder.kr';
export const DEMO_PLATFORM_EMAIL = 'platform@onorder.kr';
export const OTHER_STORE_ID = 'sample-store-2';
export const AI_COST_PER_MINUTE = 0.05; // 활성 시간 기준 분당 단가(USD)

export const FALLBACK_SETTINGS: Omit<StoreSettings, 'storeId' | 'storeName'> = {
  logoText: '버거온',
  themeColor: '#DA291C',
  characterId: 'default',
  voice: 'noeul',
  voiceSpeed: 1,
  idleHelpSeconds: 15,
  revisitThreshold: 3,
  bounceThreshold: 2,
  repeatTapThreshold: 3,
  helpCooldownSeconds: 60,
  accessibilityFontScale: 1.35,
  terminalPosition: 'bottom-center',
  receiptPosition: 'bottom-left',
  resetSeconds: 10,
  aiDailyLimitMinutes: 120,
};

export function defaultCategories(): Category[] {
  return [
    { id: 'recommend', name: '추천 메뉴', sortOrder: 0 },
    { id: 'burger', name: '햄버거', sortOrder: 1 },
    { id: 'chicken', name: '치킨', sortOrder: 2 },
    { id: 'side', name: '사이드', sortOrder: 3 },
    { id: 'drink', name: '음료', sortOrder: 4 },
    { id: 'dessert', name: '디저트', sortOrder: 5 },
  ];
}

function fallbackMenu(): MenuItem[] {
  const base = {
    storeId: DEMO_STORE_ID,
    image: '',
    description: '',
    ingredients: [],
    allergens: [],
    spicyLevel: 0 as const,
    softness: 2 as const,
    options: [],
    soldOut: false,
    recommended: false,
    setAvailable: false,
    setPriceDelta: 0,
  };
  return [
    { ...base, id: 'bulgogi-burger', name: '불고기버거', category: 'burger', price: 4500, setAvailable: true, setPriceDelta: 2400, recommended: true, options: [{ id: 'add-cheese', name: '치즈 추가', priceDelta: 500 }] },
    { ...base, id: 'chicken-burger', name: '치킨버거', category: 'burger', price: 4900, setAvailable: true, setPriceDelta: 2400 },
    { ...base, id: 'spicy-burger', name: '매운버거', category: 'burger', price: 5200, setAvailable: true, setPriceDelta: 2400, soldOut: true, spicyLevel: 3 },
    { ...base, id: 'french-fries', name: '감자튀김', category: 'side', price: 2000, isDefaultSetSide: true, setUpcharge: 0 },
    { ...base, id: 'cheese-sticks', name: '치즈스틱', category: 'side', price: 2500, setUpcharge: 500 },
    { ...base, id: 'cola', name: '콜라', category: 'drink', price: 1800, isDefaultSetDrink: true, setUpcharge: 0 },
    { ...base, id: 'cider', name: '사이다', category: 'drink', price: 1800, setUpcharge: 0 },
  ];
}

// kiosk 구현자가 작성하는 shared/menu-seed.ts를 읽는다. 파일이 없으면 최소한의 예비 메뉴를 사용한다.
let usedFallbackMenu = false;
async function loadMenuSeed(): Promise<{ menu: MenuItem[]; categories: Category[]; settings: Partial<StoreSettings> }> {
  try {
    const modulePath = '../shared/menu-seed';
    const mod = await import(/* @vite-ignore */ modulePath);
    const menu: MenuItem[] = mod.SEED_MENU ?? mod.default ?? [];
    if (menu.length > 0) {
      return { menu, categories: mod.SEED_CATEGORIES ?? defaultCategories(), settings: mod.DEFAULT_SETTINGS ?? {} };
    }
  } catch {
    console.warn('[seed] shared/menu-seed.ts를 불러오지 못해서 예비 메뉴를 사용합니다.');
  }
  usedFallbackMenu = true;
  return { menu: fallbackMenu(), categories: defaultCategories(), settings: {} };
}

// 결정적 난수(예시 데이터가 실행할 때마다 달라지지 않도록 한다)
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const FLOW: Screen[] = ['start', 'menu', 'set', 'side', 'drink', 'cart', 'confirm', 'payMethod', 'payment', 'done'];

// 예시 세션, event, 주문을 생성한다. 모두 isDemoSeed=true로 표시된다.
function seedActivity(db: Db, storeId: string, menu: MenuItem[], days: number, perDay: number, seed: number) {
  const rand = rng(seed);
  const mains = menu.filter((m) => !m.soldOut && m.category !== 'side' && m.category !== 'drink');
  const side = menu.find((m) => m.isDefaultSetSide) ?? menu.find((m) => m.category === 'side');
  const drink = menu.find((m) => m.isDefaultSetDrink) ?? menu.find((m) => m.category === 'drink');
  if (mains.length === 0) return;
  let orderNumber = 100;
  const now = new Date();
  for (let d = days - 1; d >= 0; d--) {
    for (let i = 0; i < perDay; i++) {
      const hour = 9 + Math.floor(rand() * 12);
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d, hour, Math.floor(rand() * 60), Math.floor(rand() * 60));
      const useAi = rand() < 0.35;
      const abandonAt = rand() < 0.18 ? 1 + Math.floor(rand() * 6) : -1;
      if (start.getTime() > now.getTime() - 10 * 60_000) continue; // 미래 시각의 예시 데이터는 생성하지 않는다
      const sessionId = `seed-${storeId}-${d}-${i}`;
      db.kioskSessions.push({ id: sessionId, storeId, startedAt: start.toISOString(), isDemoSeed: true });
      let t = start.getTime();
      const push = (type: InteractionEvent['type'], screen?: Screen, extra: Partial<InteractionEvent> = {}) =>
        db.events.push({ id: randomUUID(), storeId, sessionId, type, screen, at: new Date(t).toISOString(), isDemoSeed: true, ...extra });
      push('session_start', 'start');
      let completed = true;
      for (let s = 0; s < FLOW.length; s++) {
        const screen = FLOW[s];
        push('screen_view', screen);
        if (s === abandonAt) {
          t += 20_000 + rand() * 20_000;
          push('order_abandoned', screen);
          completed = false;
          break;
        }
        if (screen === 'menu' && useAi) {
          push('idle_detected', screen);
          push('help_offered', screen);
          t += 3000;
          push('help_accepted', screen);
          push('voice_started', screen);
        }
        const taps = screen === 'done' ? 0 : 1 + Math.floor(rand() * (useAi ? 1 : 3));
        for (let k = 0; k < taps; k++) {
          t += 2000 + rand() * (screen === 'menu' ? 14_000 : 6000);
          if (useAi && s > 1 && s < 6) push('ai_action', screen, { source: 'ai', actionId: `seed-${screen}` });
          else push('user_touch', screen, { source: 'user', actionId: `seed-${screen}` });
        }
        if (useAi && screen === 'drink' && rand() < 0.3) push('ai_interrupted', screen);
        if (screen === 'cart') push('cart_updated', screen);
        if (screen === 'confirm') push('order_confirmed', screen);
        if (screen === 'payment') push('payment_started', screen);
      }
      if (completed) {
        if (useAi) push('voice_ended', 'done');
        const main = mains[Math.floor(rand() * mains.length)];
        const isSet = main.setAvailable && rand() < 0.7;
        const quantity = rand() < 0.2 ? 2 : 1;
        const unit = main.price + (isSet ? main.setPriceDelta : 0);
        orderNumber += 1;
        const durationSec = Math.round((t - start.getTime()) / 1000);
        push('payment_completed', 'done', { data: { result: 'approved' } });
        db.orders.push({
          id: `seed-order-${storeId}-${d}-${i}`,
          storeId,
          orderNumber,
          createdAt: new Date(t).toISOString(),
          diningMode: rand() < 0.6 ? 'eatIn' : 'takeOut',
          items: [
            {
              itemId: main.id,
              name: main.name,
              isSet,
              sideName: isSet ? side?.name : undefined,
              drinkName: isSet ? drink?.name : undefined,
              optionNames: [],
              quantity,
              unitPrice: unit,
              linePrice: unit * quantity,
            },
          ],
          totalPrice: unit * quantity,
          paymentStatus: 'approved',
          payMethod: 'card',
          status: d === 0 && rand() < 0.3 ? 'preparing' : 'completed',
          aiUsed: useAi,
          durationSec,
          sessionId,
          isDemoSeed: true,
        });
        if (useAi) {
          const seconds = 30 + Math.round(rand() * 60);
          db.aiUsage.push({
            storeId,
            sessionId,
            seconds,
            estimatedCost: +((seconds / 60) * AI_COST_PER_MINUTE).toFixed(4),
            at: new Date(t).toISOString(),
            isDemoSeed: true,
          });
        }
      }
      push('session_end', completed ? 'done' : undefined);
    }
  }
}

export function emptySubscription(organizationId: string): SubscriptionRow {
  return {
    organizationId,
    planId: 'free',
    status: 'none',
    nextBillingDate: null,
    cancelAtPeriodEnd: false,
    pendingPlanId: null,
    lastFailureReason: null,
    failedAttempts: 0,
    cancelledAt: null,
  };
}

// 새 매장에 기본 메뉴, 카테고리, 설정을 준비한다.
export async function provisionStore(db: Db, storeId: string, storeName: string, organizationId: string, isDemoSeed = false) {
  const { menu, categories, settings } = await loadMenuSeed();
  const now = new Date().toISOString();
  db.stores.push({ id: storeId, organizationId, name: storeName, serviceActive: true, createdAt: now, isDemoSeed: isDemoSeed || undefined });
  db.kiosks.push({ id: `kiosk-${storeId}-1`, storeId, name: '1번 키오스크', lastSeenAt: null });
  db.categories[storeId] = categories.map((c) => ({ ...c }));
  db.menu.push(...menu.map((m) => ({ ...m, storeId, options: m.options.map((o) => ({ ...o })) })));
  db.settings[storeId] = { ...FALLBACK_SETTINGS, ...settings, storeId, storeName };
  return menu;
}

export async function createSeedDb(): Promise<Db> {
  const now = new Date().toISOString();
  const db: Db = {
    users: [],
    organizations: [],
    stores: [],
    storeMembers: [],
    kiosks: [],
    categories: {},
    menu: [],
    settings: {},
    orders: [],
    kioskSessions: [],
    events: [],
    aiUsage: [],
    subscriptions: [],
    billingMethods: [],
    subscriptionPayments: [],
    webhookEvents: [],
    grobleCheckouts: [],
    auditLogs: [],
    errorLogs: [],
    tokens: {},
  };
  const addStore = async (storeId: string, storeName: string, orgId: string, email: string, days: number, perDay: number, seed: number) => {
    const userId = `user-${storeId}`;
    db.users.push({ id: userId, email, passwordHash: hashPassword('demo1234'), role: 'owner', createdAt: now });
    db.organizations.push({ id: orgId, name: storeName, customerKey: randomUUID(), createdAt: now, isDemoSeed: true });
    const menu = await provisionStore(db, storeId, storeName, orgId, true);
    db.storeMembers.push({ storeId, userId, role: 'owner' });
    db.subscriptions.push(emptySubscription(orgId));
    seedActivity(db, storeId, menu, days, perDay, seed);
  };
  await addStore(DEMO_STORE_ID, '버거온 데모점', 'org-demo', DEMO_OWNER_EMAIL, 7, 14, 20261227);
  await addStore(OTHER_STORE_ID, '버거온 예시 2호점', 'org-sample-2', 'sample2@onorder.kr', 3, 5, 777);
  db.users.push({ id: 'user-platform', email: DEMO_PLATFORM_EMAIL, passwordHash: hashPassword('demo1234'), role: 'platform', createdAt: now });
  return db;
}

// ---------- 데모 구현: memory + JSON 파일 ----------
export class DemoStore implements DataStore {
  kind = 'demo' as const;
  private timer: NodeJS.Timeout | null = null;
  // file이 null이면 파일에 기록하지 않는다(test 용도)
  constructor(private file: string | null = path.resolve(process.cwd(), 'server/.data/demo-db.json')) {}

  async load(): Promise<Db> {
    if (this.file && fs.existsSync(this.file)) {
      try {
        const saved = JSON.parse(fs.readFileSync(this.file, 'utf8')) as Db;
        const fresh = await createSeedDb();
        const merged = { ...fresh, ...saved }; // 이후 version에서 추가된 table이 누락되지 않도록 seed와 병합한다
        // seed에 새로 추가된 메뉴가 저장된 데이터에 없으면 덧붙인다.
        for (const m of fresh.menu) if (!merged.menu.some((x) => x.id === m.id && x.storeId === m.storeId)) merged.menu.push(m);
        return merged;
      } catch {
        console.warn('[demo-store] 저장된 데이터를 읽지 못해서 초기 데이터로 시작합니다.');
      }
    }
    return createSeedDb();
  }

  save(db: Db): void {
    // 예비 메뉴로 시작한 경우에는 파일에 기록하지 않는다(이후에 실제 메뉴 seed가 반영되도록 한다)
    if (!this.file || this.timer || usedFallbackMenu) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      try {
        fs.mkdirSync(path.dirname(this.file!), { recursive: true });
        fs.writeFileSync(this.file!, JSON.stringify(db));
      } catch (error) {
        console.warn('[demo-store] 데이터를 파일에 기록하지 못했습니다.', error);
      }
    }, 500);
    this.timer.unref();
  }
}
