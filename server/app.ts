import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { randomBytes, randomUUID } from 'node:crypto';
import type { CartLine, HealthInfo, InteractionEvent, MenuItem, Order, OrderStatus, PayMethod, PlanId, StoreSettings } from '../shared/types';
import { EVENT_TYPES } from '../shared/types';
import { unitPrice } from '../shared/pricing';
import type { PlansResponse, PlatformOverview, PlatformStoreRow, StatSource } from './api-types';
import { buildAnalytics, buildDashboard } from './analytics';
import { requestPlan } from './ai/plan';
import { createLiveSession } from './live/session';
import { BillingService, HttpError, PLANS, createProvider, grobleConfigFromEnv, type PaymentProvider } from './billing';
import {
  AI_COST_PER_MINUTE,
  DEMO_OWNER_EMAIL,
  DEMO_PLATFORM_EMAIL,
  DemoStore,
  createSeedDb,
  emptySubscription,
  hashPassword,
  provisionStore,
  verifyPassword,
  type DataStore,
  type Db,
  type UserRow,
} from './db';

const ALLOWED_TOOLS = new Set([
  'get_screen', 'get_menu', 'search_menu', 'get_item_details', 'recommend_items', 'navigate', 'select_item', 'select_option',
  'add_to_cart', 'remove_from_cart', 'update_quantity', 'modify_cart_item', 'go_back', 'open_cart', 'request_confirmation',
  'cancel_action', 'end_assistance', 'press_button',
]);
const ORDER_STATUSES: OrderStatus[] = ['pending_payment', 'paid', 'preparing', 'completed', 'cancelled'];

export interface AppOptions {
  store?: DataStore;
  provider?: PaymentProvider;
  env?: NodeJS.ProcessEnv;
}

export async function createApp(options: AppOptions = {}) {
  const env = options.env ?? process.env;
  const store = options.store ?? new DemoStore();
  const db: Db = await store.load();
  const persist = () => store.save(db);
  const billing = new BillingService(db, options.provider ?? createProvider(env), persist, grobleConfigFromEnv(env));
  const terraModel = env.OPENAI_TERRA_MODEL ?? 'gpt-6.1-terra';
  const liveModel = env.OPENAI_REALTIME_MODEL ?? 'gpt-live-1.2';

  const app = express();
  app.use(cors());
  // 그로블 webhook은 서명을 원본 body로 검증해야 하므로, 전역 JSON parser보다 먼저 raw body로 받는다
  app.post('/api/webhooks/groble', express.raw({ type: () => true, limit: '1mb' }), (req, res) => {
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
    const result = billing.handleGrobleWebhook(rawBody, req.headers);
    res.status(result.status).json(result.body);
  });
  app.use(
    express.json({
      limit: '8mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    }),
  );
  const api = express.Router();
  app.use('/api', api);

  // ---------- 공통 helper ----------
  const getUser = (req: Request): UserRow => {
    const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    // 데모 계정의 token은 고정값이다. serverless 환경에서는 요청마다 서버 instance가 달라서 memory에 저장한 token을 찾지 못하기 때문이다.
    const demoEmail = token === 'demo:owner' ? DEMO_OWNER_EMAIL : token === 'demo:platform' ? DEMO_PLATFORM_EMAIL : null;
    const user = demoEmail ? db.users.find((u) => u.email === demoEmail) : token ? db.users.find((u) => u.id === db.tokens[token]) : undefined;
    if (!user) throw new HttpError(401, '로그인이 필요합니다.');
    return user;
  };
  const getStore = (storeId: string) => {
    const found = db.stores.find((s) => s.id === storeId);
    if (!found) throw new HttpError(404, '존재하지 않는 매장입니다.');
    return found;
  };
  // 매장 관리자 API: 로그인한 사용자가 해당 매장에 소속되어 있는지 검증한다.
  const requireMember = (req: Request) => {
    const user = getUser(req);
    const found = getStore(String(req.params.id));
    const isMember = db.storeMembers.some((m) => m.storeId === found.id && m.userId === user.id);
    if (!isMember && user.role !== 'platform') throw new HttpError(403, '이 매장의 데이터에 접근할 권한이 없습니다.');
    return { user, store: found };
  };
  const requirePlatform = (req: Request) => {
    const user = getUser(req);
    if (user.role !== 'platform') throw new HttpError(403, '서비스 운영자만 접근할 수 있습니다.');
    return user;
  };
  const orgOf = (user: UserRow): string => {
    const membership = db.storeMembers.find((m) => m.userId === user.id);
    const found = membership && db.stores.find((s) => s.id === membership.storeId);
    if (!found) throw new HttpError(400, '소속된 매장이 없는 계정입니다.');
    return found.organizationId;
  };
  const userStores = (user: UserRow) =>
    (user.role === 'platform' ? db.stores : db.stores.filter((s) => db.storeMembers.some((m) => m.userId === user.id && m.storeId === s.id))).map((s) => ({ id: s.id, name: s.name }));
  const issueToken = (user: UserRow) => {
    const token = randomBytes(24).toString('hex');
    db.tokens[token] = user.id;
    persist();
    return { token, user: { id: user.id, email: user.email, role: user.role }, stores: userStores(user) };
  };
  const audit = (userId: string | null, action: string, target: string) => db.auditLogs.push({ at: new Date().toISOString(), userId, action, target });
  const statSource = (req: Request): StatSource => (['measured', 'seed'].includes(String(req.query.source)) ? (String(req.query.source) as StatSource) : 'all');
  const storeMenu = (storeId: string) => db.menu.filter((m) => m.storeId === storeId);
  const checkAiLimit = (storeId: string) => {
    const today = new Date().toDateString();
    const usedSeconds = db.aiUsage.filter((u) => u.storeId === storeId && !u.isDemoSeed && new Date(u.at).toDateString() === today).reduce((sum, u) => sum + u.seconds, 0);
    if (usedSeconds >= db.settings[storeId].aiDailyLimitMinutes * 60) throw new HttpError(429, '오늘의 AI 사용량 한도에 도달했습니다.');
  };

  // ---------- 상태 ----------
  api.get('/health', (_req, res) => {
    const health: HealthInfo = { ai: env.OPENAI_API_KEY ? 'live' : 'demo', db: store.kind, payments: billing.mode, aiModel: terraModel };
    res.json(health);
  });

  // ---------- 인증 ----------
  api.post('/auth/signup', async (req, res) => {
    const { email, password, storeName } = req.body ?? {};
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, '올바른 이메일 주소를 입력해 주세요.');
    if (typeof password !== 'string' || password.length < 8) throw new HttpError(400, '비밀번호는 8자 이상이어야 합니다.');
    if (typeof storeName !== 'string' || !storeName.trim()) throw new HttpError(400, '매장 이름을 입력해 주세요.');
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new HttpError(409, '이미 가입된 이메일 주소입니다.');
    const now = new Date().toISOString();
    const user: UserRow = { id: randomUUID(), email, passwordHash: hashPassword(password), role: 'owner', createdAt: now };
    const orgId = `org-${randomUUID().slice(0, 8)}`;
    const storeId = `store-${randomUUID().slice(0, 8)}`;
    db.users.push(user);
    db.organizations.push({ id: orgId, name: storeName.trim(), customerKey: randomUUID(), createdAt: now });
    await provisionStore(db, storeId, storeName.trim(), orgId);
    db.storeMembers.push({ storeId, userId: user.id, role: 'owner' });
    db.subscriptions.push(emptySubscription(orgId));
    audit(user.id, 'signup', storeId);
    res.status(201).json(issueToken(user));
  });

  api.post('/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const user = db.users.find((u) => u.email.toLowerCase() === String(email ?? '').toLowerCase());
    if (!user || !verifyPassword(String(password ?? ''), user.passwordHash)) throw new HttpError(401, '이메일 주소 또는 비밀번호가 올바르지 않습니다.');
    res.json(issueToken(user));
  });

  // 데모 체험용 진입. 예시 매장의 관리자 또는 서비스 운영자 계정으로 로그인한다.
  api.post('/auth/demo-login', (req, res) => {
    const email = req.body?.role === 'platform' ? DEMO_PLATFORM_EMAIL : DEMO_OWNER_EMAIL;
    res.json({ ...issueToken(db.users.find((u) => u.email === email)!), token: req.body?.role === 'platform' ? 'demo:platform' : 'demo:owner', demo: true });
  });

  api.get('/auth/me', (req, res) => {
    const user = getUser(req);
    res.json({ user: { id: user.id, email: user.email, role: user.role }, stores: userStores(user) });
  });

  // ---------- 키오스크 (공개 endpoint. 관리자 권한을 부여하지 않으며, 조회와 주문 기록만 가능하다) ----------
  api.get('/stores/:id/kiosk-config', (req, res) => {
    const found = getStore(req.params.id);
    if (!found.serviceActive) throw new HttpError(403, '서비스 이용이 중지된 매장입니다.');
    const kiosk = db.kiosks.find((k) => k.storeId === found.id);
    if (kiosk) kiosk.lastSeenAt = new Date().toISOString();
    res.json({ menu: storeMenu(found.id), categories: db.categories[found.id] ?? [], settings: db.settings[found.id] });
  });

  api.post('/stores/:id/sessions', (req, res) => {
    const found = getStore(req.params.id);
    const sessionId = randomUUID();
    db.kioskSessions.push({ id: sessionId, storeId: found.id, startedAt: new Date().toISOString() });
    persist();
    res.status(201).json({ sessionId });
  });

  api.post('/stores/:id/events', (req, res) => {
    const found = getStore(req.params.id);
    const incoming: unknown[] = Array.isArray(req.body?.events) ? req.body.events : [];
    let accepted = 0;
    for (const raw of incoming.slice(0, 500)) {
      const event = raw as Partial<InteractionEvent>;
      // 사전에 정의된 event만 받고, 필요한 최소한의 익명 행동 정보만 저장한다
      if (!event || typeof event.sessionId !== 'string' || !EVENT_TYPES.includes(event.type as never)) continue;
      db.events.push({
        id: randomUUID(),
        storeId: found.id,
        sessionId: event.sessionId,
        type: event.type!,
        screen: event.screen,
        actionId: typeof event.actionId === 'string' ? event.actionId.slice(0, 100) : undefined,
        source: event.source === 'ai' ? 'ai' : event.source === 'user' ? 'user' : undefined,
        at: typeof event.at === 'string' && !Number.isNaN(Date.parse(event.at)) ? event.at : new Date().toISOString(),
        data: event.data && typeof event.data === 'object' ? event.data : undefined,
      });
      accepted += 1;
    }
    if (accepted) persist();
    res.json({ accepted });
  });

  api.post('/stores/:id/orders', (req, res) => {
    const found = getStore(req.params.id);
    const menu = storeMenu(found.id);
    const { sessionId, diningMode, aiUsed, durationSec } = req.body ?? {};
    const cart: CartLine[] = Array.isArray(req.body?.cart) ? req.body.cart : [];
    if (cart.length === 0) throw new HttpError(400, '장바구니가 비어 있습니다.');
    if (diningMode !== 'eatIn' && diningMode !== 'takeOut') throw new HttpError(400, '매장 식사 또는 포장 여부가 필요합니다.');
    const available = (id: string | undefined, label: string, category?: string): MenuItem => {
      const item = menu.find((m) => m.id === id);
      if (!item) throw new HttpError(400, `존재하지 않는 ${label}입니다: ${id}`);
      if (item.soldOut) throw new HttpError(409, `품절된 ${label}입니다: ${item.name}`);
      if (category && item.category !== category) throw new HttpError(400, `${label}(으)로 선택할 수 없는 메뉴입니다: ${item.name}`);
      return item;
    };
    // 금액은 client가 보낸 값을 사용하지 않고, 서버의 메뉴 데이터를 기준으로 다시 계산한다
    const items = cart.map((line) => {
      const item = available(line.itemId, '메뉴');
      const quantity = Number(line.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new HttpError(400, '수량이 올바르지 않습니다.');
      const isSet = Boolean(line.isSet);
      if (isSet && !item.setAvailable) throw new HttpError(400, `세트로 주문할 수 없는 메뉴입니다: ${item.name}`);
      const side = isSet ? available(line.sideId, '사이드', 'side') : undefined;
      const drink = isSet ? available(line.drinkId, '음료', 'drink') : undefined;
      const optionIds = Array.isArray(line.optionIds) ? line.optionIds : [];
      const optionNames = optionIds.map((optionId) => {
        const option = item.options.find((o) => o.id === optionId);
        if (!option) throw new HttpError(400, `존재하지 않는 옵션입니다: ${optionId}`);
        return option.name;
      });
      const unit = unitPrice({ itemId: item.id, isSet, sideId: side?.id, drinkId: drink?.id, optionIds }, menu);
      return { itemId: item.id, name: item.name, isSet, sideName: side?.name, drinkName: drink?.name, optionNames, quantity, unitPrice: unit, linePrice: unit * quantity };
    });
    const order: Order = {
      id: randomUUID(),
      storeId: found.id,
      orderNumber: Math.max(100, ...db.orders.filter((o) => o.storeId === found.id).map((o) => o.orderNumber)) + 1,
      createdAt: new Date().toISOString(),
      diningMode,
      items,
      totalPrice: items.reduce((sum, item) => sum + item.linePrice, 0),
      paymentStatus: 'pending',
      status: 'pending_payment',
      aiUsed: Boolean(aiUsed),
      durationSec: Number.isFinite(Number(durationSec)) ? Math.max(0, Math.round(Number(durationSec))) : 0,
      sessionId: typeof sessionId === 'string' ? sessionId : 'unknown',
    };
    db.orders.push(order);
    persist();
    res.status(201).json(order);
  });

  // 가상 카드 단말기(또는 실제 단말기 adapter)의 승인 결과를 기록한다. 승인 결과가 없으면 결제 완료로 처리되지 않는다.
  // 키오스크의 음식 주문 결제에는 실제 PG 결제를 연결하지 않는다.
  api.post('/stores/:id/orders/:orderId/payment', (req, res) => {
    const found = getStore(req.params.id);
    const order = db.orders.find((o) => o.id === req.params.orderId && o.storeId === found.id);
    if (!order) throw new HttpError(404, '존재하지 않는 주문입니다.');
    const { payMethod, result, durationSec } = req.body ?? {};
    // 현금은 키오스크에서 받지 않는다. 결제 수단만 기록하고, 결제 상태는 승인되지 않은 상태(pending)로 둔다.
    const cashPending = payMethod === 'cash' && result === 'pending';
    if (payMethod === 'cash' && !cashPending) throw new HttpError(400, '현금 결제는 키오스크에서 승인할 수 없습니다.');
    if (!cashPending && !['approved', 'failed', 'cancelled'].includes(result)) throw new HttpError(400, '결제 결과가 올바르지 않습니다.');
    if (order.paymentStatus === 'approved') {
      if (result === 'approved') return res.json(order); // 이미 승인된 주문의 중복 요청
      throw new HttpError(409, '이미 결제가 승인된 주문입니다.');
    }
    if (['card', 'check', 'easy', 'cash'].includes(payMethod)) order.payMethod = payMethod as PayMethod;
    if (Number.isFinite(Number(durationSec))) order.durationSec = Math.max(0, Math.round(Number(durationSec)));
    if (cashPending) {
      order.paymentStatus = 'pending';
      order.status = 'pending_payment';
      persist();
      return res.json(order);
    }
    order.paymentStatus = result;
    order.status = result === 'approved' ? 'paid' : result === 'cancelled' ? 'cancelled' : 'pending_payment';
    persist();
    res.json(order);
  });

  // ---------- AI 안내원 ----------
  // 모델이 누를 버튼(data-action-id)을 JSON으로 출력한다. 서버가 검증한 뒤에 키오스크에 전달한다.
  // 시연용 예시 주문(녹음된 발화)을 저장한다. 로컬 개발 서버에서만 동작하며, public/example/example.json에 기록해서 함께 배포할 수 있게 한다.
  api.post('/dev/example', async (req, res) => {
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') throw new HttpError(404, '개발 서버에서만 사용할 수 있습니다.');
    const steps = Array.isArray(req.body?.steps) ? req.body.steps : [];
    const clean = steps
      .filter((s: any) => typeof s?.text === 'string' && typeof s?.audio === 'string' && s.audio.startsWith('data:audio/wav;base64,'))
      .slice(0, 30)
      .map((s: any) => ({ text: s.text.slice(0, 500), audio: s.audio }));
    if (!clean.length) throw new HttpError(400, 'steps가 필요합니다.');
    const fs = await import('node:fs');
    const path = await import('node:path');
    const dir = path.resolve(process.cwd(), 'public/example');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'example.json'), JSON.stringify({ steps: clean }));
    res.json({ ok: true, steps: clean.length });
  });

  api.post('/stores/:id/assistant/plan', async (req, res) => {
    const found = getStore(req.params.id);
    if (!env.OPENAI_API_KEY) return res.status(503).json({ demo: true, message: 'OPENAI_API_KEY가 설정되지 않아서 데모 mode로 동작합니다.' });
    checkAiLimit(found.id);
    const { utterance, snapshot, history, sessionId } = req.body ?? {};
    if (typeof utterance !== 'string' || !utterance.trim()) throw new HttpError(400, 'utterance가 필요합니다.');
    if (!snapshot || typeof snapshot !== 'object' || !Array.isArray(snapshot.availableActions)) throw new HttpError(400, 'snapshot이 필요합니다.');
    try {
      res.json(await requestPlan(env.OPENAI_API_KEY, terraModel, found.name, storeMenu(found.id), { sessionId, utterance, snapshot, history: Array.isArray(history) ? history : [] }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      db.errorLogs.push({ at: new Date().toISOString(), path: req.path, message });
      res.status(502).json({ error: 'AI 응답을 받지 못했습니다.', detail: message });
    }
  });

  // 실시간 음성(WebRTC) 세션. 브라우저의 SDP offer를 받아서 서버가 API key로 세션을 생성하고 SDP answer를 반환한다.
  api.post('/stores/:id/realtime/session', async (req, res) => {
    const found = getStore(req.params.id);
    if (!env.OPENAI_API_KEY) return res.status(503).json({ demo: true, message: 'OPENAI_API_KEY가 설정되지 않아서 데모 mode로 동작합니다.' });
    checkAiLimit(found.id);
    const settings = db.settings[found.id];
    const result = await createLiveSession({
      apiKey: env.OPENAI_API_KEY,
      liveModel,
      delegationModel: env.OPENAI_DELEGATION_MODEL ?? terraModel,
      voice: settings.voice || 'noeul',
      storeName: found.name,
      menu: storeMenu(found.id),
      allowedTools: ALLOWED_TOOLS,
      body: req.body ?? {},
    });
    if (!result.ok) {
      if (result.status === 400) throw new HttpError(400, result.error);
      db.errorLogs.push({ at: new Date().toISOString(), path: req.path, message: `실시간 음성 세션 생성 실패(${result.upstreamStatus ?? '-'}): ${result.detail ?? ''}` });
      return res.status(result.status).json({ error: result.error, upstreamStatus: result.upstreamStatus ?? null, detail: result.detail });
    }
    res.status(201).json(result.body);
  });

  // 안내원의 말을 자연스러운 음성(mp3)으로 합성한다. 실시간 음성이 연결되지 않은 경우에 사용한다.
  api.post('/stores/:id/tts', async (req, res) => {
    const found = getStore(req.params.id);
    if (!env.OPENAI_API_KEY) return res.status(503).json({ demo: true, message: 'OPENAI_API_KEY가 설정되지 않아서 데모 mode로 동작합니다.' });
    checkAiLimit(found.id);
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 300) : '';
    if (!text) throw new HttpError(400, 'text가 필요합니다.');
    const upstream = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts', voice: env.OPENAI_TTS_VOICE || 'coral', input: text, response_format: 'mp3' }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!upstream.ok) {
      const detail = ((await upstream.json().catch(() => ({}))) as any)?.error?.message ?? null;
      db.errorLogs.push({ at: new Date().toISOString(), path: req.path, message: `음성 합성 실패(${upstream.status}): ${detail ?? ''}` });
      return res.status(502).json({ error: '음성을 합성하지 못했습니다.', upstreamStatus: upstream.status, detail });
    }
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    res.send(Buffer.from(await upstream.arrayBuffer()));
  });

  api.post('/stores/:id/ai-usage', (req, res) => {
    const found = getStore(req.params.id);
    const seconds = Math.max(0, Math.min(3600, Number(req.body?.seconds) || 0));
    // 예상 비용은 client가 보낸 값이 아니라 서버의 단가로 계산한다
    const row = { storeId: found.id, sessionId: String(req.body?.sessionId ?? 'unknown'), seconds, estimatedCost: +((seconds / 60) * AI_COST_PER_MINUTE).toFixed(4), at: new Date().toISOString() };
    db.aiUsage.push(row);
    persist();
    res.status(201).json(row);
  });

  // ---------- 매장 관리자 ----------
  const sanitizeItem = (body: any, base: MenuItem): MenuItem => {
    const next: MenuItem = { ...base };
    for (const key of ['name', 'category', 'image', 'description', 'easyDescription'] as const) {
      if (typeof body[key] === 'string') next[key] = body[key];
    }
    for (const key of ['price', 'setPriceDelta', 'setUpcharge'] as const) {
      if (body[key] !== undefined && body[key] !== null) {
        const value = Number(body[key]);
        if (!Number.isFinite(value) || value < 0) throw new HttpError(400, '가격은 0 이상의 숫자여야 합니다.');
        next[key] = Math.round(value);
      }
    }
    for (const key of ['ingredients', 'allergens', 'tags'] as const) {
      if (Array.isArray(body[key])) next[key] = body[key].map(String);
    }
    for (const key of ['setAvailable', 'soldOut', 'recommended', 'isDefaultSetSide', 'isDefaultSetDrink'] as const) {
      if (body[key] !== undefined) next[key] = Boolean(body[key]);
    }
    if (body.spicyLevel !== undefined) next.spicyLevel = Math.min(3, Math.max(0, Math.round(Number(body.spicyLevel) || 0))) as MenuItem['spicyLevel'];
    if (body.softness !== undefined) next.softness = Math.min(3, Math.max(1, Math.round(Number(body.softness) || 1))) as MenuItem['softness'];
    if (Array.isArray(body.options)) {
      next.options = body.options.map((o: any) => ({ id: String(o.id || `opt-${randomUUID().slice(0, 6)}`), name: String(o.name ?? ''), priceDelta: Math.round(Number(o.priceDelta) || 0) }));
    }
    if (!next.name.trim()) throw new HttpError(400, '메뉴 이름을 입력해 주세요.');
    return next;
  };

  api.get('/stores/:id/menu', (req, res) => {
    const { store: found } = requireMember(req);
    res.json({ menu: storeMenu(found.id), categories: db.categories[found.id] ?? [] });
  });

  api.post('/stores/:id/menu', (req, res) => {
    const { user, store: found } = requireMember(req);
    const id = typeof req.body?.id === 'string' && /^[a-z0-9-]+$/.test(req.body.id) ? req.body.id : `item-${randomUUID().slice(0, 8)}`;
    if (storeMenu(found.id).some((m) => m.id === id)) throw new HttpError(409, '이미 존재하는 메뉴 ID입니다.');
    const item = sanitizeItem(req.body ?? {}, {
      id, storeId: found.id, name: '', category: 'burger', image: '', price: 0, description: '', ingredients: [], allergens: [],
      spicyLevel: 0, softness: 2, setAvailable: false, setPriceDelta: 0, options: [], soldOut: false, recommended: false,
    });
    db.menu.push(item);
    audit(user.id, 'menu.create', `${found.id}/${id}`);
    persist();
    res.status(201).json(item);
  });

  api.put('/stores/:id/menu/:itemId', (req, res) => {
    const { user, store: found } = requireMember(req);
    const index = db.menu.findIndex((m) => m.storeId === found.id && m.id === req.params.itemId);
    if (index < 0) throw new HttpError(404, '존재하지 않는 메뉴입니다.');
    db.menu[index] = sanitizeItem(req.body ?? {}, db.menu[index]);
    audit(user.id, 'menu.update', `${found.id}/${req.params.itemId}`);
    persist();
    res.json(db.menu[index]);
  });

  api.delete('/stores/:id/menu/:itemId', (req, res) => {
    const { user, store: found } = requireMember(req);
    const before = db.menu.length;
    db.menu = db.menu.filter((m) => !(m.storeId === found.id && m.id === req.params.itemId));
    if (db.menu.length === before) throw new HttpError(404, '존재하지 않는 메뉴입니다.');
    audit(user.id, 'menu.delete', `${found.id}/${req.params.itemId}`);
    persist();
    res.json({ deleted: true });
  });

  api.get('/stores/:id/categories', (req, res) => {
    const { store: found } = requireMember(req);
    res.json(db.categories[found.id] ?? []);
  });

  api.put('/stores/:id/categories', (req, res) => {
    const { user, store: found } = requireMember(req);
    if (!Array.isArray(req.body?.categories)) throw new HttpError(400, '카테고리 목록이 필요합니다.');
    db.categories[found.id] = req.body.categories.map((c: any, index: number) => ({ id: String(c.id || `cat-${randomUUID().slice(0, 6)}`), name: String(c.name ?? ''), sortOrder: Number.isFinite(Number(c.sortOrder)) ? Number(c.sortOrder) : index }));
    audit(user.id, 'categories.update', found.id);
    persist();
    res.json(db.categories[found.id]);
  });

  api.get('/stores/:id/settings', (req, res) => {
    const { store: found } = requireMember(req);
    res.json(db.settings[found.id]);
  });

  api.put('/stores/:id/settings', (req, res) => {
    const { user, store: found } = requireMember(req);
    const current = db.settings[found.id] as unknown as Record<string, unknown>;
    const next: Record<string, unknown> = { ...current };
    for (const [key, value] of Object.entries(req.body ?? {})) {
      if (key === 'terminalDirection') {
        if (value === null) delete next.terminalDirection;
        else if (typeof value === 'string' && ['up', 'down', 'left', 'right'].includes(value)) next.terminalDirection = value;
        else throw new HttpError(400, '카드 삽입 방향이 올바르지 않습니다.');
        continue;
      }
      if (!(key in current) || key === 'storeId') continue;
      if (typeof current[key] === 'number') {
        const numeric = Number(value);
        if (!Number.isFinite(numeric) || numeric < 0) throw new HttpError(400, `${key} 값이 올바르지 않습니다.`);
        next[key] = numeric;
      } else if (typeof value === 'string') {
        next[key] = value;
      }
    }
    db.settings[found.id] = next as unknown as StoreSettings;
    found.name = db.settings[found.id].storeName;
    audit(user.id, 'settings.update', found.id);
    persist();
    res.json(db.settings[found.id]);
  });

  const filterOrders = (req: Request, storeId: string) => {
    const { from, to, status, ai, source } = req.query;
    const fromTime = from && !Number.isNaN(Date.parse(String(from))) ? Date.parse(String(from)) : null;
    // 날짜만 지정한 경우(YYYY-MM-DD)에는 그날의 끝까지 포함한다
    const toTime = to && !Number.isNaN(Date.parse(String(to))) ? Date.parse(String(to)) + (String(to).length <= 10 ? 86_399_999 : 0) : null;
    return db.orders
      .filter((o) => o.storeId === storeId)
      .filter((o) => fromTime === null || Date.parse(o.createdAt) >= fromTime)
      .filter((o) => toTime === null || Date.parse(o.createdAt) <= toTime)
      .filter((o) => !status || o.status === status)
      .filter((o) => ai === undefined || ai === '' || o.aiUsed === (ai === 'true' || ai === '1'))
      .filter((o) => (source === 'measured' ? !o.isDemoSeed : source === 'seed' ? Boolean(o.isDemoSeed) : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  };

  api.get('/stores/:id/orders', (req, res) => {
    const { store: found } = requireMember(req);
    res.json({ orders: filterOrders(req, found.id) });
  });

  api.get('/stores/:id/orders.csv', (req, res) => {
    const { store: found } = requireMember(req);
    const cell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = filterOrders(req, found.id).map((o) =>
      [o.orderNumber, o.createdAt, o.items.map((i) => `${i.name}${i.isSet ? ' 세트' : ''} x${i.quantity}`).join(' / '), o.totalPrice, o.paymentStatus, o.status, o.aiUsed ? 'AI 보조' : '터치', o.durationSec, o.isDemoSeed ? '예시 데이터' : '실제 주문'].map(cell).join(','),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
    res.send('\uFEFF' + ['주문번호,주문 시간,주문 메뉴,총금액,결제 상태,주문 상태,주문 방식,소요 시간(초),데이터 구분', ...rows].join('\n'));
  });

  api.patch('/stores/:id/orders/:orderId', (req, res) => {
    const { user, store: found } = requireMember(req);
    const order = db.orders.find((o) => o.id === req.params.orderId && o.storeId === found.id);
    if (!order) throw new HttpError(404, '존재하지 않는 주문입니다.');
    if (!ORDER_STATUSES.includes(req.body?.status)) throw new HttpError(400, '주문 상태가 올바르지 않습니다.');
    order.status = req.body.status;
    audit(user.id, 'order.status', `${found.id}/${order.id}`);
    persist();
    res.json(order);
  });

  api.get('/stores/:id/dashboard', (req, res) => {
    const { store: found } = requireMember(req);
    res.json(buildDashboard(db, found.id, statSource(req)));
  });

  api.get('/stores/:id/analytics', (req, res) => {
    const { store: found } = requireMember(req);
    res.json(buildAnalytics(db, found.id, statSource(req)));
  });

  api.get('/stores/:id/kiosks', (req, res) => {
    const { store: found } = requireMember(req);
    res.json({
      kiosks: db.kiosks
        .filter((k) => k.storeId === found.id)
        .map((k) => ({ ...k, connected: k.lastSeenAt !== null && Date.now() - new Date(k.lastSeenAt).getTime() < 2 * 60_000, url: `/kiosk/${found.id}` })),
    });
  });

  api.post('/stores/:id/kiosks', (req, res) => {
    const { user, store: found } = requireMember(req);
    const plan = PLANS.find((p) => p.id === billing.getSub(found.organizationId).planId)!;
    const count = db.kiosks.filter((k) => k.storeId === found.id).length;
    if (count >= plan.maxKiosks) throw new HttpError(403, `${plan.name} 요금제에서는 키오스크를 ${plan.maxKiosks}대까지 등록할 수 있습니다.`);
    const kiosk = { id: `kiosk-${randomUUID().slice(0, 8)}`, storeId: found.id, name: String(req.body?.name || `${count + 1}번 키오스크`), lastSeenAt: null };
    db.kiosks.push(kiosk);
    audit(user.id, 'kiosk.create', `${found.id}/${kiosk.id}`);
    persist();
    res.status(201).json(kiosk);
  });

  // ---------- 구독 결제 (B2B. 키오스크의 음식 주문 결제와는 완전히 분리되어 있다) ----------
  api.get('/plans', (_req, res) => {
    const body: PlansResponse = { plans: PLANS, paymentMode: billing.mode, provider: billing.mode === 'groble' ? 'groble' : billing.provider.id };
    res.json(body);
  });
  api.get('/billing/subscription', (req, res) => {
    res.json(billing.view(orgOf(getUser(req))));
  });
  api.get('/billing/payments', (req, res) => {
    res.json({ payments: billing.payments(orgOf(getUser(req))) });
  });
  api.post('/billing/subscribe', async (req, res) => {
    const user = getUser(req);
    const result = await billing.subscribe(orgOf(user), req.body?.planId as PlanId);
    audit(user.id, 'billing.subscribe', String(req.body?.planId));
    res.json(result);
  });
  // mock mode: body { mockCard?: 'success' | 'fail' }로 모의 카드를 등록한다. test 또는 live mode: 카드 등록 창에 필요한 값을 반환한다.
  api.post('/billing/method', async (req, res) => {
    const user = getUser(req);
    const authKey = billing.provider.mode === 'mock' ? (req.body?.mockCard === 'fail' ? 'mock-fail' : 'mock') : '';
    res.json(await billing.registerMethod(orgOf(user), authKey));
  });
  // 카드 등록 창의 성공 URL에서 받은 authKey를 서버가 빌링키로 교환한다. 브라우저의 성공 URL만으로는 구독 권한이 부여되지 않는다.
  api.post('/billing/confirm', async (req, res) => {
    const user = getUser(req);
    const { authKey, customerKey } = req.body ?? {};
    if (typeof authKey !== 'string' || !authKey) throw new HttpError(400, 'authKey가 필요합니다.');
    res.json(await billing.registerMethod(orgOf(user), authKey, typeof customerKey === 'string' ? customerKey : undefined));
  });
  api.post('/billing/change-plan', async (req, res) => {
    const user = getUser(req);
    const result = await billing.changePlan(orgOf(user), req.body?.planId as PlanId);
    audit(user.id, 'billing.change-plan', String(req.body?.planId));
    res.json(result);
  });
  api.post('/billing/cancel', (req, res) => {
    const user = getUser(req);
    audit(user.id, 'billing.cancel', orgOf(user));
    res.json(billing.cancel(orgOf(user)));
  });

  api.post('/webhooks/payments', (req, res) => {
    const rawBody = (req as Request & { rawBody?: string }).rawBody ?? '';
    const verified = billing.provider.verifyWebhook(rawBody, req.headers);
    const eventId = String(req.body?.eventId ?? req.body?.data?.paymentKey ?? randomUUID());
    if (db.webhookEvents.some((e) => e.id === eventId)) return res.json({ duplicate: true }); // 중복 수신
    db.webhookEvents.push({ id: eventId, receivedAt: new Date().toISOString(), verified, payload: req.body });
    persist();
    if (!verified) return res.status(401).json({ error: 'webhook 서명을 검증하지 못했습니다.' });
    // 검증된 event만 결제 상태에 반영한다
    const data = req.body?.data ?? {};
    if (req.body?.eventType === 'BILLING_DELETED' && data.billingKey) {
      db.billingMethods = db.billingMethods.filter((m) => m.billingKey !== data.billingKey);
    }
    if (req.body?.eventType === 'PAYMENT_STATUS_CHANGED' && data.paymentKey && ['CANCELED', 'ABORTED', 'EXPIRED'].includes(data.status)) {
      const payment = db.subscriptionPayments.find((p) => p.paymentKey === data.paymentKey);
      if (payment) {
        payment.status = 'failed';
        payment.failReason = `결제 상태 변경: ${data.status}`;
      }
    }
    res.json({ received: true });
  });

  // ---------- 서비스 운영자 ----------
  const storeRows = (): PlatformStoreRow[] =>
    db.stores.map((s) => {
      const owner = db.storeMembers.find((m) => m.storeId === s.id && m.role === 'owner');
      const sub = billing.getSub(s.organizationId);
      return {
        storeId: s.id,
        storeName: s.name,
        organizationId: s.organizationId,
        ownerEmail: db.users.find((u) => u.id === owner?.userId)?.email ?? null,
        planId: sub.planId,
        subscriptionStatus: sub.status,
        kiosks: db.kiosks.filter((k) => k.storeId === s.id).length,
        serviceActive: s.serviceActive,
        isDemoSeed: Boolean(s.isDemoSeed),
      };
    });

  api.get('/platform/overview', (req, res) => {
    requirePlatform(req);
    const subs = db.organizations.map((o) => billing.getSub(o.id));
    const planCounts: Record<PlanId, number> = { free: 0, standard: 0, pro: 0, enterprise: 0 };
    subs.forEach((s) => (planCounts[s.planId] += 1));
    const paying = subs.filter((s) => s.status === 'active' || s.status === 'past_due');
    const cancelled = subs.filter((s) => s.status === 'cancelled').length;
    const aiByStore = db.stores.map((s) => {
      const usage = db.aiUsage.filter((u) => u.storeId === s.id);
      return { storeId: s.id, storeName: s.name, seconds: usage.reduce((a, u) => a + u.seconds, 0), estimatedCost: +usage.reduce((a, u) => a + u.estimatedCost, 0).toFixed(4) };
    });
    const overview: PlatformOverview = {
      totalStores: db.stores.length,
      activeStores: db.stores.filter((s) => s.serviceActive).length,
      kiosks: db.kiosks.length,
      mrr: paying.reduce((sum, s) => sum + (PLANS.find((p) => p.id === s.planId)?.monthlyPrice ?? 0), 0),
      planCounts,
      churnRate: paying.length + cancelled ? +(cancelled / (paying.length + cancelled)).toFixed(3) : null,
      failedPayments: db.subscriptionPayments.filter((p) => p.status === 'failed').slice(-50).reverse(),
      aiByStore,
      totalAiCost: +aiByStore.reduce((a, s) => a + s.estimatedCost, 0).toFixed(4),
      includesDemoSeed: db.stores.some((s) => s.isDemoSeed),
    };
    res.json(overview);
  });

  api.get('/platform/stores', (req, res) => {
    requirePlatform(req);
    const q = String(req.query.q ?? '').toLowerCase();
    res.json({ stores: storeRows().filter((row) => !q || row.storeName.toLowerCase().includes(q) || (row.ownerEmail ?? '').toLowerCase().includes(q) || row.storeId.includes(q)) });
  });

  api.patch('/platform/stores/:id/subscription', (req, res) => {
    const user = requirePlatform(req);
    const found = getStore(req.params.id);
    const sub = billing.getSub(found.organizationId);
    const { planId, status, serviceActive } = req.body ?? {};
    if (planId !== undefined) {
      if (!PLANS.some((p) => p.id === planId)) throw new HttpError(400, '존재하지 않는 요금제입니다.');
      sub.planId = planId;
      sub.pendingPlanId = null;
    }
    if (status !== undefined) {
      if (!['active', 'past_due', 'cancelled', 'none'].includes(status)) throw new HttpError(400, '구독 상태가 올바르지 않습니다.');
      sub.status = status;
    }
    if (serviceActive !== undefined) found.serviceActive = Boolean(serviceActive);
    audit(user.id, 'platform.subscription', found.id);
    persist();
    res.json(storeRows().find((row) => row.storeId === found.id));
  });

  api.get('/platform/errors', (req, res) => {
    requirePlatform(req);
    res.json({ errors: db.errorLogs.slice(-200).reverse(), auditLogs: db.auditLogs.slice(-100).reverse() });
  });

  // ---------- 데모 초기화 ----------
  api.post('/demo/reset', async (_req, res) => {
    if (store.kind !== 'demo') throw new HttpError(403, '데모 저장소에서만 초기화할 수 있습니다.');
    const fresh = await createSeedDb();
    // 예시 계정의 로그인 상태는 유지한다
    const tokens = Object.fromEntries(Object.entries(db.tokens).filter(([, userId]) => fresh.users.some((u) => u.id === userId)));
    Object.assign(db, fresh, { tokens });
    persist();
    res.json({ reset: true });
  });

  api.use((_req, res) => {
    res.status(404).json({ error: '존재하지 않는 API입니다.' });
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
    const status = (error as { status?: number })?.status;
    if (status && status >= 400 && status < 500) return res.status(status).json({ error: '요청 형식이 올바르지 않습니다.' });
    const message = error instanceof Error ? error.message : String(error);
    db.errorLogs.push({ at: new Date().toISOString(), path: req.path, message });
    console.error('[server] 처리하지 못한 오류:', error);
    res.status(500).json({ error: '서버에서 오류가 발생했습니다.' });
  });

  return { app, db, billing };
}
