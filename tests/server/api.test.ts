import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../../server/app';
import { DemoStore, OTHER_STORE_ID } from '../../server/db';
import { sanitizePlan } from '../../server/ai/plan';
import { DEMO_STORE_ID, type MenuItem } from '../../shared/types';
import { unitPrice } from '../../shared/pricing';

const GROBLE_SECRET = 'test-groble-secret';

async function startServer(env: Record<string, string> = {}) {
  // 파일에 기록하지 않는 데모 저장소와, 외부 key가 없는 환경으로 실행한다
  const created = await createApp({ store: new DemoStore(null), env: env as NodeJS.ProcessEnv });
  const server: Server = await new Promise((resolve) => {
    const s = created.app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  const call = async (path: string, init: { method?: string; body?: unknown; token?: string; raw?: string; headers?: Record<string, string> } = {}) => {
    const response = await fetch(base + path, {
      method: init.method ?? (init.body !== undefined || init.raw !== undefined ? 'POST' : 'GET'),
      headers: { 'Content-Type': 'application/json', ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}), ...init.headers },
      body: init.raw ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
    });
    const text = await response.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
    return { status: response.status, json };
  };
  return { ...created, server, call };
}

describe('온오더 서버 (데모 저장소)', () => {
  let ctx: Awaited<ReturnType<typeof startServer>>;
  let menu: MenuItem[];
  let ownerToken: string;

  beforeAll(async () => {
    ctx = await startServer();
    menu = (await ctx.call(`/stores/${DEMO_STORE_ID}/kiosk-config`)).json.menu;
    ownerToken = (await ctx.call('/auth/demo-login', { body: {} })).json.token;
  });
  afterAll(() => {
    ctx.server.close();
  });

  it('key가 없으면 AI와 결제가 데모 mode로 표시된다', async () => {
    const health = (await ctx.call('/health')).json;
    expect(health).toMatchObject({ ai: 'demo', db: 'demo', payments: 'mock' });
    expect((await ctx.call(`/stores/${DEMO_STORE_ID}/assistant/plan`, { body: { utterance: '안녕', snapshot: { availableActions: [] } } })).status).toBe(503);
  });

  it('주문 금액을 서버가 메뉴 데이터로 다시 계산한다', async () => {
    const burger = menu.find((m) => m.setAvailable && !m.soldOut)!;
    const side = menu.find((m) => m.category === 'side' && !m.soldOut)!;
    const drink = menu.find((m) => m.category === 'drink' && !m.soldOut)!;
    const line = { lineId: 'x', itemId: burger.id, isSet: true, sideId: side.id, drinkId: drink.id, optionIds: [], quantity: 2 };
    // client가 조작한 금액을 함께 보내도 무시된다
    const { status, json } = await ctx.call(`/stores/${DEMO_STORE_ID}/orders`, { body: { sessionId: 's1', diningMode: 'eatIn', cart: [line], aiUsed: false, durationSec: 40, totalPrice: 1 } });
    expect(status).toBe(201);
    expect(json.totalPrice).toBe(unitPrice(line, menu) * 2);
    expect(json.paymentStatus).toBe('pending');
    // 승인 결과가 기록되기 전에는 결제 완료가 아니다
    const paid = await ctx.call(`/stores/${DEMO_STORE_ID}/orders/${json.id}/payment`, { body: { payMethod: 'card', result: 'approved' } });
    expect(paid.json).toMatchObject({ paymentStatus: 'approved', status: 'paid' });
  });

  it('품절 메뉴와 존재하지 않는 메뉴의 주문을 거부한다', async () => {
    const target = menu.find((m) => m.soldOut && m.category !== 'side' && m.category !== 'drink') ?? menu[menu.length - 1];
    if (!target.soldOut) {
      await ctx.call(`/stores/${DEMO_STORE_ID}/menu/${target.id}`, { method: 'PUT', token: ownerToken, body: { soldOut: true } });
    }
    const order = (itemId: string) => ctx.call(`/stores/${DEMO_STORE_ID}/orders`, { body: { sessionId: 's2', diningMode: 'takeOut', cart: [{ lineId: 'a', itemId, isSet: false, optionIds: [], quantity: 1 }] } });
    expect((await order(target.id)).status).toBe(409);
    expect((await order('no-such-item')).status).toBe(400);
  });

  it('관리자가 변경한 가격이 키오스크 설정에 반영된다', async () => {
    const item = menu.find((m) => !m.soldOut)!;
    const updated = await ctx.call(`/stores/${DEMO_STORE_ID}/menu/${item.id}`, { method: 'PUT', token: ownerToken, body: { price: item.price + 300 } });
    expect(updated.status).toBe(200);
    const config = (await ctx.call(`/stores/${DEMO_STORE_ID}/kiosk-config`)).json;
    expect(config.menu.find((m: MenuItem) => m.id === item.id).price).toBe(item.price + 300);
  });

  it('다른 매장의 데이터에 접근할 수 없고, 로그인하지 않으면 관리자 API를 사용할 수 없다', async () => {
    expect((await ctx.call(`/stores/${DEMO_STORE_ID}/orders`)).status).toBe(401);
    expect((await ctx.call(`/stores/${DEMO_STORE_ID}/orders`, { token: ownerToken })).status).toBe(200);
    for (const path of ['orders', 'menu', 'settings', 'dashboard', 'analytics']) {
      expect((await ctx.call(`/stores/${OTHER_STORE_ID}/${path}`, { token: ownerToken })).status).toBe(403);
    }
    expect((await ctx.call(`/stores/${OTHER_STORE_ID}/menu/x`, { method: 'PUT', token: ownerToken, body: { price: 1 } })).status).toBe(403);
    expect((await ctx.call('/platform/overview', { token: ownerToken })).status).toBe(403);
    const signup = await ctx.call('/auth/signup', { body: { email: 'new-owner@example.com', password: 'password123', storeName: '새 매장' } });
    expect(signup.status).toBe(201);
    expect((await ctx.call(`/stores/${DEMO_STORE_ID}/orders`, { token: signup.json.token })).status).toBe(403);
    expect((await ctx.call(`/stores/${signup.json.stores[0].id}/orders`, { token: signup.json.token })).status).toBe(200);
    const platformToken = (await ctx.call('/auth/demo-login', { body: { role: 'platform' } })).json.token;
    expect((await ctx.call('/platform/overview', { token: platformToken })).status).toBe(200);
  });

  it('키오스크에서 수집한 event가 분석 통계에 실제 측정 데이터로 집계된다', async () => {
    const before = (await ctx.call(`/stores/${DEMO_STORE_ID}/analytics?source=measured`, { token: ownerToken })).json;
    const at = new Date().toISOString();
    await ctx.call(`/stores/${DEMO_STORE_ID}/events`, {
      body: { events: [{ sessionId: 'measured-1', type: 'session_start', at }, { sessionId: 'measured-1', type: 'help_offered', at }, { sessionId: 'measured-1', type: 'not_a_real_event', at }] },
    });
    const after = (await ctx.call(`/stores/${DEMO_STORE_ID}/analytics?source=measured`, { token: ownerToken })).json;
    expect(after.measuredSessionCount).toBe(before.measuredSessionCount + 1);
    expect(after.helpOffered).toBe(before.helpOffered + 1);
    expect(after.seedSessionCount).toBeGreaterThan(0);
  });

  it('모의 구독 결제: 결제 수단 등록 후에만 활성화되고, 같은 기간에 중복 결제되지 않는다', async () => {
    const token = (await ctx.call('/auth/signup', { body: { email: 'billing@example.com', password: 'password123', storeName: '결제 테스트점' } })).json.token;
    const first = await ctx.call('/billing/subscribe', { token, body: { planId: 'standard' } });
    expect(first.json.status).toBe('requires_payment_method');
    expect(first.json.subscription.planId).toBe('free');
    // 동시에 두 번 요청해도 한 번만 결제된다
    const [a, b] = await Promise.all([ctx.call('/billing/method', { token, body: {} }), ctx.call('/billing/method', { token, body: {} })]);
    expect([a.json.status, b.json.status]).toContain('active');
    await ctx.call('/billing/subscribe', { token, body: { planId: 'standard' } });
    const payments = (await ctx.call('/billing/payments', { token })).json.payments;
    expect(payments.filter((p: any) => p.status === 'paid' && p.planId === 'standard')).toHaveLength(1);
    const sub = (await ctx.call('/billing/subscription', { token })).json;
    expect(sub).toMatchObject({ planId: 'standard', status: 'active', paymentMode: 'mock' });
    expect(sub.billingMethodLabel).toContain('모의 카드');

    // 업그레이드는 즉시 결제, 다운그레이드와 해지는 다음 결제일에 적용
    expect((await ctx.call('/billing/change-plan', { token, body: { planId: 'pro' } })).json.subscription.planId).toBe('pro');
    const down = await ctx.call('/billing/change-plan', { token, body: { planId: 'standard' } });
    expect(down.json).toMatchObject({ status: 'scheduled', subscription: { planId: 'pro', pendingPlanId: 'standard' } });
    const cancel = await ctx.call('/billing/cancel', { token, body: {} });
    expect(cancel.json.subscription).toMatchObject({ planId: 'pro', cancelAtPeriodEnd: true });

    // 정기결제 scheduler를 두 번 실행해도 한 번만 처리된다
    const future = new Date(Date.now() + 40 * 24 * 3600_000);
    await ctx.billing.runDueBilling(future);
    await ctx.billing.runDueBilling(future);
    expect((await ctx.call('/billing/subscription', { token })).json).toMatchObject({ planId: 'free', status: 'cancelled' });
  });

  it('모의 결제가 실패하면 구독 권한을 부여하지 않는다', async () => {
    const token = (await ctx.call('/auth/signup', { body: { email: 'fail@example.com', password: 'password123', storeName: '결제 실패점' } })).json.token;
    await ctx.call('/billing/subscribe', { token, body: { planId: 'pro' } });
    const result = await ctx.call('/billing/method', { token, body: { mockCard: 'fail' } });
    expect(result.json.status).toBe('payment_failed');
    expect(result.json.subscription.planId).toBe('free');
  });

  it('AI의 조작 계획에서 화면에 없는 버튼과 결제 승인 버튼을 제거하고, 결제 수단 선택 버튼은 허용한다', () => {
    const plan = sanitizePlan(
      { say: '네', actions: [{ press: 'item-a' }, { press: 'pay-card' }, { press: 'pay-test-complete' }, { press: 'virtual-approve' }, { press: 'virtual-retry' }, { press: 'item-zzz' }], continue: true },
      ['item-a', 'pay-card', 'pay-test-complete', 'virtual-approve', 'virtual-retry'],
    );
    expect(plan.actions).toEqual([{ press: 'item-a' }, { press: 'pay-card' }]);
    // 결제 수단을 고르는 버튼(현금 포함)은 화면에 있을 때에만 누를 수 있다
    expect(sanitizePlan({ say: '네', actions: [{ press: 'pay-cash' }, { press: 'mode-eatIn' }], continue: false }, ['pay-cash', 'mode-eatIn']).actions).toEqual([{ press: 'pay-cash' }, { press: 'mode-eatIn' }]);
    expect(sanitizePlan({ say: '네', actions: [{ press: 'pay-card' }], continue: true }, ['item-a'])).toMatchObject({ actions: [], continue: false });
    // 결제를 승인하는 버튼만 남으면 누를 버튼이 없으므로 반복을 멈춘다
    expect(sanitizePlan({ say: '네', actions: [{ press: 'pay-test-complete' }], continue: true }, ['pay-test-complete'])).toMatchObject({ actions: [], continue: false });
  });

  it('선택한 포장 또는 매장 식사가 주문에 반영된다', async () => {
    const item = menu.find((m) => !m.soldOut && !m.setAvailable)!;
    const cart = [{ lineId: 'd', itemId: item.id, isSet: false, optionIds: [], quantity: 1 }];
    for (const diningMode of ['takeOut', 'eatIn']) {
      const created = await ctx.call(`/stores/${DEMO_STORE_ID}/orders`, { body: { sessionId: `dine-${diningMode}`, diningMode, cart, aiUsed: false, durationSec: 10 } });
      expect(created.status).toBe(201);
      expect(created.json.diningMode).toBe(diningMode);
      const listed = (await ctx.call(`/stores/${DEMO_STORE_ID}/orders`, { token: ownerToken })).json;
      const orders = Array.isArray(listed) ? listed : listed.orders;
      expect(orders.find((o: any) => o.id === created.json.id).diningMode).toBe(diningMode);
    }
  });

  it('현금 주문은 주문번호가 발급되지만 결제가 승인된 것으로 기록되지 않는다', async () => {
    const item = menu.find((m) => !m.soldOut && !m.setAvailable)!;
    const cart = [{ lineId: 'c', itemId: item.id, isSet: false, optionIds: [], quantity: 1 }];
    const created = await ctx.call(`/stores/${DEMO_STORE_ID}/orders`, { body: { sessionId: 'cash-1', diningMode: 'takeOut', cart, aiUsed: true, durationSec: 20 } });
    const path = `/stores/${DEMO_STORE_ID}/orders/${created.json.id}/payment`;
    const cash = await ctx.call(path, { body: { payMethod: 'cash', result: 'pending' } });
    expect(cash.status).toBe(200);
    expect(cash.json.orderNumber).toBeGreaterThan(0);
    expect(cash.json).toMatchObject({ payMethod: 'cash', paymentStatus: 'pending', status: 'pending_payment' });
    // 키오스크는 현금 결제를 승인할 수 없다
    expect((await ctx.call(path, { body: { payMethod: 'cash', result: 'approved' } })).status).toBe(400);
    // 카드 결제에는 pending 결과를 사용할 수 없다
    expect((await ctx.call(path, { body: { payMethod: 'card', result: 'pending' } })).status).toBe(400);
    const listed = (await ctx.call(`/stores/${DEMO_STORE_ID}/orders`, { token: ownerToken })).json;
    const orders = Array.isArray(listed) ? listed : listed.orders;
    expect(orders.find((o: any) => o.id === created.json.id)).toMatchObject({ payMethod: 'cash', paymentStatus: 'pending' });
  });
});

describe('그로블 구독 결제', () => {
  let ctx: Awaited<ReturnType<typeof startServer>>;
  let token: string;
  let ref: string;

  const send = (event: unknown, options: { secret?: string; key?: string } = {}) => {
    const raw = JSON.stringify(event);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac('sha256', options.secret ?? GROBLE_SECRET).update(`${timestamp}.${raw}`).digest('hex');
    return ctx.call('/webhooks/groble', { raw, headers: { 'X-Groble-Signature': signature, 'X-Groble-Timestamp': timestamp, 'X-Groble-Idempotency-Key': options.key ?? (event as { id: string }).id } });
  };
  const completed = (id: string, amount = 49000) => ({
    id,
    type: 'subscription_payment.completed',
    occurredAt: new Date().toISOString(),
    data: { object: { merchantUid: `m-${id}`, sellerReference: ref, content: { id: 'c1', paymentType: 'SUBSCRIPTION' }, pricing: { currency: 'KRW', finalAmount: amount }, subscription: { billingReason: 'INITIAL', currentRound: 1, nextBillingDate: '2027-01-27', status: 'ACTIVE', billingCycleMonths: 1 } } },
  });

  beforeAll(async () => {
    ctx = await startServer({ GROBLE_LINK_STANDARD: 'https://groble.im/payment/onorder-standard', GROBLE_WEBHOOK_SECRET: GROBLE_SECRET });
    token = (await ctx.call('/auth/signup', { body: { email: 'groble@example.com', password: 'password123', storeName: '그로블 테스트점' } })).json.token;
  });
  afterAll(() => {
    ctx.server.close();
  });

  it('구독을 신청하면 결제창 link만 반환하고 구독은 활성화하지 않는다', async () => {
    const { json } = await ctx.call('/billing/subscribe', { token, body: { planId: 'standard' } });
    expect(json).toMatchObject({ status: 'pending_checkout', mode: 'groble' });
    expect(json.ref).toMatch(/^[A-Za-z0-9\-_.:=~]{1,128}$/);
    expect(json.checkoutUrl).toBe(`https://groble.im/payment/onorder-standard?ref=${json.ref}`);
    expect(json.subscription).toMatchObject({ planId: 'free', pendingPlanId: 'standard' });
    ref = json.ref;
  });

  it('서명이 틀린 webhook은 401로 거부하고 구독을 활성화하지 않는다', async () => {
    expect((await send(completed('evt_bad'), { secret: 'wrong-secret' })).status).toBe(401);
    expect((await ctx.call('/billing/subscription', { token })).json.planId).toBe('free');
  });

  it('금액이 요금제 가격과 다르면 구독을 활성화하지 않는다', async () => {
    expect((await send(completed('evt_amount', 100))).json.result).toBe('amount_mismatch');
    expect((await ctx.call('/billing/subscription', { token })).json.planId).toBe('free');
  });

  it('서명이 유효한 결제 완료 webhook으로 구독이 활성화되고, 같은 Idempotency-Key는 한 번만 처리된다', async () => {
    const first = await send(completed('evt_1'));
    expect(first.status).toBe(200);
    const second = await send(completed('evt_1'));
    expect(second.json.duplicate).toBe(true);
    expect((await ctx.call('/billing/subscription', { token })).json).toMatchObject({ planId: 'standard', status: 'active', paymentMode: 'groble' });
    const payments = (await ctx.call('/billing/payments', { token })).json.payments;
    expect(payments.filter((p: any) => p.status === 'paid')).toHaveLength(1);
  });

  it('해지는 그로블에서 진행하도록 안내하고, 종료 webhook이 오면 권한을 종료한다', async () => {
    const cancel = await ctx.call('/billing/cancel', { token, body: {} });
    expect(cancel.json.status).toBe('external_action_required');
    expect(cancel.json.subscription.status).toBe('active');
    await send({ id: 'evt_term', type: 'subscription.terminated', occurredAt: new Date(Date.now() + 1000).toISOString(), data: { object: { sellerReference: ref } } });
    expect((await ctx.call('/billing/subscription', { token })).json).toMatchObject({ planId: 'free', status: 'cancelled' });
  });
});
