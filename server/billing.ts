// B2B 구독 결제. 결제 서비스는 PaymentProvider interface 뒤에 분리되어 있으므로, 다른 provider를 추가할 때에는
// 이 interface를 구현한 class를 작성하고 createProvider()에 등록하면 된다.
import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { PaymentMode, Plan, PlanId } from '../shared/types';
import type { BillingActionResponse, SubscriptionPayment, SubscriptionView } from './api-types';
import type { Db, SubscriptionRow } from './db';
import { emptySubscription } from './db';

export const PLANS: Plan[] = [
  { id: 'free', name: 'Free', monthlyPrice: 0, maxKiosks: 1, aiMinutesPerMonth: 30, features: ['데모 키오스크 1대', '제한된 AI 체험'] },
  { id: 'standard', name: 'Standard', monthlyPrice: 49000, maxKiosks: 1, aiMinutesPerMonth: 600, features: ['매장 1개', '키오스크 1대', '기본 AI 안내', '기본 주문 분석'] },
  { id: 'pro', name: 'Pro', monthlyPrice: 149000, maxKiosks: 5, aiMinutesPerMonth: 3000, features: ['키오스크 최대 5대', '고급 접근성 분석', '캐릭터 및 브랜드 설정', '확장된 AI 사용량'] },
  { id: 'enterprise', name: 'Enterprise', monthlyPrice: null, maxKiosks: 999, aiMinutesPerMonth: 0, features: ['프랜차이즈 지원', '다중 매장 관리', '맞춤형 연동', '별도 문의'] },
];
const PLAN_RANK: Record<PlanId, number> = { free: 0, standard: 1, pro: 2, enterprise: 3 };

export interface ChargeResult {
  ok: boolean;
  paymentKey: string | null;
  receiptUrl: string | null;
  failReason: string | null;
}

export interface PaymentProvider {
  id: string;
  mode: PaymentMode;
  clientKey: string | null; // 브라우저에 전달해도 되는 공개 key
  issueBillingKey(input: { authKey: string; customerKey: string }): Promise<{ billingKey: string; label: string }>;
  charge(input: { billingKey: string; customerKey: string; amount: number; orderId: string; orderName: string; idempotencyKey: string }): Promise<ChargeResult>;
  deleteBillingKey(billingKey: string): Promise<void>;
  // webhook의 진위를 검증한다. 검증에 실패하면 false를 반환한다.
  verifyWebhook(rawBody: string, headers: Record<string, string | string[] | undefined>): boolean;
}

// ---------- 모의 결제 (PG key가 없을 때의 기본값. 실제 결제가 이루어지지 않는다) ----------
export class MockProvider implements PaymentProvider {
  id = 'mock';
  mode: PaymentMode = 'mock';
  clientKey = null;
  private charged = new Map<string, ChargeResult>();

  async issueBillingKey({ authKey }: { authKey: string; customerKey: string }) {
    // authKey가 'mock-fail'이면 결제가 실패하는 모의 카드를 등록한다(결제 실패 흐름의 시연 용도)
    const fail = authKey === 'mock-fail';
    return { billingKey: `mock-billing-${fail ? 'fail' : 'ok'}-${randomUUID()}`, label: fail ? '모의 카드(결제 실패용) **** 0002' : '모의 카드 **** 4242' };
  }
  async charge({ billingKey, idempotencyKey }: { billingKey: string; idempotencyKey: string }) {
    const previous = this.charged.get(idempotencyKey);
    if (previous) return previous; // 동일한 멱등성 key로는 다시 결제하지 않는다
    const result: ChargeResult = billingKey.startsWith('mock-billing-fail')
      ? { ok: false, paymentKey: null, receiptUrl: null, failReason: '모의 결제: 카드 한도 초과' }
      : { ok: true, paymentKey: `mock-pay-${randomUUID()}`, receiptUrl: null, failReason: null };
    this.charged.set(idempotencyKey, result);
    return result;
  }
  async deleteBillingKey() {}
  verifyWebhook() {
    return true;
  }
}

// ---------- 토스페이먼츠 자동결제 ----------
// 공식 문서를 조사한 결과를 기준으로 작성했으며, 실제 key로 호출해서 검증하지는 못했다.
export class TossProvider implements PaymentProvider {
  id = 'tosspayments';
  mode: PaymentMode;
  clientKey: string;
  private base = 'https://api.tosspayments.com';
  constructor(clientKey: string, private secretKey: string, private webhookSecret: string | undefined, mode: PaymentMode) {
    this.clientKey = clientKey;
    this.mode = mode;
  }
  private async post(pathname: string, body: unknown, idempotencyKey?: string, attempt = 0): Promise<{ status: number; json: any }> {
    const response = await fetch(this.base + pathname, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(this.secretKey + ':').toString('base64')}`,
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey.slice(0, 300) } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(65_000),
    });
    const json: any = await response.json().catch(() => ({}));
    // 동일한 key의 요청이 처리 중이면 같은 key로 다시 요청한다
    if (response.status === 409 && json?.code === 'IDEMPOTENT_REQUEST_PROCESSING' && attempt < 3) {
      await new Promise((r) => setTimeout(r, 1500));
      return this.post(pathname, body, idempotencyKey, attempt + 1);
    }
    return { status: response.status, json };
  }
  async issueBillingKey({ authKey, customerKey }: { authKey: string; customerKey: string }) {
    const { status, json } = await this.post('/v1/billing/authorizations/issue', { authKey, customerKey });
    if (status >= 300 || !json.billingKey) throw new Error(json?.message ?? '빌링키를 발급하지 못했습니다.');
    const masked: string = json.card?.number ?? '';
    return { billingKey: json.billingKey as string, label: `${json.card?.cardType ?? ''}카드 **** ${masked.slice(-4)}`.trim() };
  }
  async charge(input: { billingKey: string; customerKey: string; amount: number; orderId: string; orderName: string; idempotencyKey: string }) {
    const { status, json } = await this.post(
      `/v1/billing/${encodeURIComponent(input.billingKey)}`,
      { customerKey: input.customerKey, amount: input.amount, orderId: input.orderId, orderName: input.orderName },
      input.idempotencyKey,
    );
    // 승인 응답의 상태와 금액을 서버에서 검증한 경우에만 성공으로 처리한다
    if (status < 300 && json.status === 'DONE' && json.totalAmount === input.amount) {
      return { ok: true, paymentKey: json.paymentKey ?? null, receiptUrl: json.receipt?.url ?? null, failReason: null };
    }
    return { ok: false, paymentKey: json.paymentKey ?? null, receiptUrl: null, failReason: json?.message ?? `결제 승인 실패(${status})` };
  }
  async deleteBillingKey(billingKey: string) {
    await fetch(`${this.base}/v1/billing/${encodeURIComponent(billingKey)}`, {
      method: 'DELETE',
      headers: { Authorization: `Basic ${Buffer.from(this.secretKey + ':').toString('base64')}` },
    });
  }
  verifyWebhook(rawBody: string, headers: Record<string, string | string[] | undefined>) {
    if (!this.webhookSecret) return false;
    const signature = String(headers['tosspayments-webhook-signature'] ?? '');
    const time = String(headers['tosspayments-webhook-transmission-time'] ?? '');
    if (!signature || !time) return false;
    if (Math.abs(Date.now() - new Date(time).getTime()) > 5 * 60_000) return false;
    const expected = createHmac('sha256', this.webhookSecret).update(`${rawBody}:${time}`).digest();
    return signature.split(',').some((part) => {
      const candidate = Buffer.from(part.trim().replace(/^v1:/, ''), 'base64');
      return candidate.length === expected.length && timingSafeEqual(candidate, expected);
    });
  }
}

export function createProvider(env: NodeJS.ProcessEnv = process.env): PaymentProvider {
  const clientKey = env.TOSS_CLIENT_KEY;
  const secretKey = env.TOSS_SECRET_KEY;
  if (!clientKey || !secretKey) return new MockProvider();
  const isLiveKey = secretKey.startsWith('live_') && clientKey.startsWith('live_');
  if (isLiveKey) {
    // 실제 운영 결제는 운영 key와 명시적인 운영 설정이 모두 적용된 경우에만 허용한다
    if (env.PAYMENTS_LIVE !== 'true') {
      console.warn('[billing] 운영 key가 설정되어 있지만 PAYMENTS_LIVE=true가 아니므로 모의 결제 mode로 동작합니다.');
      return new MockProvider();
    }
    return new TossProvider(clientKey, secretKey, env.TOSS_WEBHOOK_SECRET, 'live');
  }
  if (!secretKey.startsWith('test_') || !clientKey.startsWith('test_')) {
    console.warn('[billing] 결제 key의 형식을 확인할 수 없어서 모의 결제 mode로 동작합니다.');
    return new MockProvider();
  }
  return new TossProvider(clientKey, secretKey, env.TOSS_WEBHOOK_SECRET, 'test');
}

function addMonth(from: Date): string {
  const next = new Date(from);
  next.setMonth(next.getMonth() + 1);
  return next.toISOString();
}

// ---------- 그로블(Groble) ----------
// 그로블은 결제 조회 API와 SDK가 없으므로, 요금제별 결제창 link로 이동시킨 뒤 서명된 webhook으로 결제를 확인한다.
// 정기결제의 갱신은 그로블이 수행한다. 공식 문서를 조사한 결과를 기준으로 작성했으며, 실제 결제로 검증하지는 못했다.
export interface GrobleConfig {
  links: Partial<Record<PlanId, string>>;
  webhookSecret?: string;
  previousWebhookSecret?: string;
}
export function grobleConfigFromEnv(env: NodeJS.ProcessEnv = process.env): GrobleConfig {
  const links: Partial<Record<PlanId, string>> = {};
  if (env.GROBLE_LINK_STANDARD) links.standard = env.GROBLE_LINK_STANDARD;
  if (env.GROBLE_LINK_PRO) links.pro = env.GROBLE_LINK_PRO;
  return { links, webhookSecret: env.GROBLE_WEBHOOK_SECRET, previousWebhookSecret: env.GROBLE_WEBHOOK_SECRET_PREVIOUS };
}
const GROBLE_MANAGED_MESSAGE = '이 구독은 그로블에서 결제되고 있습니다. 해지와 요금제 변경은 그로블의 구독 관리 화면에서 진행해 주세요. 그로블에서 처리된 결과는 자동으로 반영됩니다.';

export class BillingService {
  private inFlight = new Set<string>(); // 동시에 실행된 요청의 중복 결제를 방지한다
  constructor(private db: Db, public provider: PaymentProvider, private persist: () => void, public groble: GrobleConfig = { links: {} }) {}

  // 화면에 표시하는 결제 mode. 그로블 link가 하나라도 설정되어 있으면 groble이다.
  get mode(): PaymentMode {
    return Object.keys(this.groble.links).length > 0 ? 'groble' : this.provider.mode;
  }

  private startGrobleCheckout(orgId: string, planId: PlanId): BillingActionResponse {
    const link = this.groble.links[planId]!;
    const ref = randomBytes(24).toString('base64url'); // 추측하기 어려운 참조값
    this.db.grobleCheckouts.push({ ref, organizationId: orgId, planId, createdAt: new Date().toISOString() });
    this.getSub(orgId).pendingPlanId = planId;
    return this.respond(orgId, 'pending_checkout', {
      mode: 'groble',
      checkoutUrl: `${link}${link.includes('?') ? '&' : '?'}ref=${ref}`,
      ref,
      message: '그로블 결제창에서 결제를 완료하면 구독이 활성화됩니다. 결제가 확인되기 전에는 구독 권한이 부여되지 않습니다.',
    });
  }

  private verifyGrobleSignature(rawBody: string, headers: Record<string, string | string[] | undefined>): boolean {
    const timestamp = String(headers['x-groble-timestamp'] ?? '');
    if (!/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
    const matches = (secret: string | undefined, signature: string) => {
      if (!secret || !signature) return false;
      const expected = Buffer.from(createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex'));
      const given = Buffer.from(signature.trim().toLowerCase());
      return expected.length === given.length && timingSafeEqual(expected, given);
    };
    return (
      matches(this.groble.webhookSecret, String(headers['x-groble-signature'] ?? '')) ||
      matches(this.groble.previousWebhookSecret, String(headers['x-groble-signature-previous'] ?? ''))
    );
  }

  // 그로블 webhook을 처리한다. 서명을 검증한 event만 구독 상태에 반영한다.
  handleGrobleWebhook(rawBody: string, headers: Record<string, string | string[] | undefined>): { status: number; body: Record<string, unknown> } {
    if (!this.groble.webhookSecret) return { status: 503, body: { error: 'GROBLE_WEBHOOK_SECRET이 설정되지 않았습니다.' } };
    if (!this.verifyGrobleSignature(rawBody, headers)) return { status: 401, body: { error: 'webhook 서명을 검증하지 못했습니다.' } };
    let event: any;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return { status: 400, body: { error: 'JSON 형식이 올바르지 않습니다.' } };
    }
    const eventKey = `groble:${String(headers['x-groble-idempotency-key'] ?? event?.id ?? '')}`;
    if (eventKey === 'groble:') return { status: 400, body: { error: 'event 식별자가 없습니다.' } };
    if (this.db.webhookEvents.some((e) => e.id === eventKey)) return { status: 200, body: { received: true, duplicate: true } };
    this.db.webhookEvents.push({ id: eventKey, receivedAt: new Date().toISOString(), verified: true, payload: event });

    const object = event?.data?.object ?? {};
    const checkout = this.db.grobleCheckouts.find((c) => c.ref === object.sellerReference);
    if (!checkout) {
      this.persist();
      return { status: 200, body: { received: true, ignored: '일치하는 참조값(sellerReference)이 없습니다.' } };
    }
    const orgId = checkout.organizationId;
    const sub = this.getSub(orgId);
    const occurredAt = typeof event.occurredAt === 'string' ? event.occurredAt : new Date().toISOString();
    // 도착 순서가 보장되지 않으므로, 이미 반영한 event보다 오래된 event는 구독 상태를 바꾸지 않는다
    const isStale = Boolean(sub.lastEventAt && Date.parse(occurredAt) < Date.parse(sub.lastEventAt));
    const plan = PLANS.find((p) => p.id === checkout.planId)!;
    const amount = Number(object.pricing?.finalAmount);
    const merchantUid = String(object.merchantUid ?? eventKey);
    const record = (status: SubscriptionPayment['status'], failReason: string | null) => {
      if (this.db.subscriptionPayments.some((p) => p.idempotencyKey === `groble:${merchantUid}`)) return;
      this.db.subscriptionPayments.push({
        id: randomUUID(), organizationId: orgId, planId: checkout.planId, amount: Number.isFinite(amount) ? amount : 0, status, mode: 'groble',
        createdAt: occurredAt, idempotencyKey: `groble:${merchantUid}`, paymentKey: merchantUid, receiptUrl: null, failReason, period: occurredAt.slice(0, 10),
      });
    };
    let note = 'applied';
    switch (event.type) {
      case 'subscription_payment.completed': {
        if (amount !== plan.monthlyPrice) {
          // 결제 금액이 요금제 가격과 다르면 구독 권한을 부여하지 않는다
          record('failed', `결제 금액(${amount})이 요금제 가격(${plan.monthlyPrice})과 일치하지 않습니다.`);
          note = 'amount_mismatch';
          break;
        }
        record('paid', null);
        if (isStale) break;
        const next = object.subscription?.nextBillingDate;
        Object.assign(sub, {
          planId: checkout.planId, status: 'active', provider: 'groble', pendingPlanId: null, cancelAtPeriodEnd: false, lastFailureReason: null, failedAttempts: 0, cancelledAt: null,
          nextBillingDate: typeof next === 'string' && !Number.isNaN(Date.parse(next)) ? new Date(next).toISOString() : addMonth(new Date(occurredAt)),
        });
        break;
      }
      case 'subscription_payment.failed':
        record('failed', '그로블 정기결제 실패');
        if (!isStale && sub.provider === 'groble' && sub.status === 'active') Object.assign(sub, { status: 'past_due', lastFailureReason: '그로블 정기결제 실패' });
        break;
      case 'subscription.cancel_requested':
        if (!isStale && sub.provider === 'groble') sub.cancelAtPeriodEnd = true;
        break;
      case 'subscription.terminated':
        if (!isStale && sub.provider === 'groble') {
          Object.assign(sub, { planId: 'free', status: 'cancelled', nextBillingDate: null, pendingPlanId: null, cancelAtPeriodEnd: false, cancelledAt: occurredAt, provider: undefined });
        }
        break;
      case 'subscription_payment.refunded': {
        const payment = this.db.subscriptionPayments.find((p) => p.idempotencyKey === `groble:${merchantUid}`);
        if (payment) Object.assign(payment, { status: 'refunded', failReason: '환불됨' });
        else note = 'payment_not_found';
        break;
      }
      default:
        note = 'unhandled_type';
    }
    if (!isStale) sub.lastEventAt = occurredAt;
    this.persist();
    return { status: 200, body: { received: true, result: isStale ? 'stale' : note } };
  }

  getSub(orgId: string): SubscriptionRow {
    let sub = this.db.subscriptions.find((s) => s.organizationId === orgId);
    if (!sub) {
      sub = emptySubscription(orgId);
      this.db.subscriptions.push(sub);
    }
    return sub;
  }

  view(orgId: string): SubscriptionView {
    const sub = this.getSub(orgId);
    const method = this.db.billingMethods.find((m) => m.organizationId === orgId);
    return {
      organizationId: orgId,
      planId: sub.planId,
      status: sub.status,
      nextBillingDate: sub.nextBillingDate,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      billingMethodLabel: method?.label ?? null,
      paymentMode: sub.provider === 'groble' ? 'groble' : this.mode,
      pendingPlanId: sub.pendingPlanId,
      lastFailureReason: sub.lastFailureReason,
    };
  }

  private respond(orgId: string, status: BillingActionResponse['status'], extra: Partial<BillingActionResponse> = {}): BillingActionResponse {
    this.persist();
    return { status, paymentMode: this.mode, subscription: this.view(orgId), ...extra };
  }

  private registration(orgId: string): BillingActionResponse['registration'] {
    if (!this.provider.clientKey) return undefined;
    const org = this.db.organizations.find((o) => o.id === orgId)!;
    return { provider: this.provider.id, clientKey: this.provider.clientKey, customerKey: org.customerKey };
  }

  // 결제를 1회 실행한다. 동일한 (조직, 플랜, 기간)에 대해서는 한 번만 결제된다.
  private async chargePlan(orgId: string, planId: PlanId, period: string): Promise<SubscriptionPayment> {
    const plan = PLANS.find((p) => p.id === planId)!;
    const idempotencyKey = `sub:${orgId}:${planId}:${period}`;
    const paid = this.db.subscriptionPayments.find((p) => p.idempotencyKey === idempotencyKey && p.status === 'paid');
    if (paid) return paid;
    if (this.inFlight.has(idempotencyKey)) throw new HttpError(409, '동일한 결제가 처리되고 있습니다. 잠시 후에 다시 확인해 주세요.');
    const method = this.db.billingMethods.find((m) => m.organizationId === orgId);
    if (!method) throw new HttpError(400, '등록된 결제 수단이 없습니다.');
    this.inFlight.add(idempotencyKey);
    try {
      const attempts = this.db.subscriptionPayments.filter((p) => p.idempotencyKey.startsWith(idempotencyKey)).length;
      const result = await this.provider.charge({
        billingKey: method.billingKey,
        customerKey: method.customerKey,
        amount: plan.monthlyPrice!,
        orderId: `onorder-${randomUUID()}`,
        orderName: `온오더 ${plan.name} 월 구독`,
        // 실패한 뒤에 다시 시도하는 결제는 새로운 key를 사용한다(성공한 결제는 위에서 이미 걸러진다)
        idempotencyKey: attempts === 0 ? idempotencyKey : `${idempotencyKey}:retry${attempts}`,
      });
      const payment: SubscriptionPayment = {
        id: randomUUID(),
        organizationId: orgId,
        planId,
        amount: plan.monthlyPrice!,
        status: result.ok ? 'paid' : 'failed',
        mode: this.provider.mode,
        createdAt: new Date().toISOString(),
        idempotencyKey: result.ok ? idempotencyKey : `${idempotencyKey}:failed${attempts}`,
        paymentKey: result.paymentKey,
        receiptUrl: result.receiptUrl,
        failReason: result.failReason,
        period,
      };
      this.db.subscriptionPayments.push(payment);
      return payment;
    } finally {
      this.inFlight.delete(idempotencyKey);
    }
  }

  // 결제가 서버에서 확인된 경우에만 구독 권한을 부여한다.
  private async activate(orgId: string, planId: PlanId): Promise<BillingActionResponse> {
    const sub = this.getSub(orgId);
    const now = new Date();
    const payment = await this.chargePlan(orgId, planId, now.toISOString().slice(0, 10));
    if (payment.status !== 'paid') {
      sub.lastFailureReason = payment.failReason;
      return this.respond(orgId, 'payment_failed', { payment, message: `결제에 실패했습니다: ${payment.failReason ?? '알 수 없는 오류'}` });
    }
    Object.assign(sub, { planId, status: 'active', nextBillingDate: addMonth(now), cancelAtPeriodEnd: false, pendingPlanId: null, lastFailureReason: null, failedAttempts: 0, cancelledAt: null });
    return this.respond(orgId, 'active', { payment });
  }

  async subscribe(orgId: string, planId: PlanId): Promise<BillingActionResponse> {
    const plan = PLANS.find((p) => p.id === planId);
    if (!plan) throw new HttpError(400, '존재하지 않는 요금제입니다.');
    if (plan.monthlyPrice === null) throw new HttpError(400, 'Enterprise 요금제는 별도 문의를 통해서만 가입할 수 있습니다.');
    const sub = this.getSub(orgId);
    if (plan.monthlyPrice === 0) return this.changePlan(orgId, 'free');
    if (sub.status === 'active' && sub.planId === planId) return this.respond(orgId, 'active', { message: '이미 이용하고 있는 요금제입니다.' });
    if (sub.provider === 'groble' && sub.status !== 'cancelled' && sub.status !== 'none') return this.respond(orgId, 'external_action_required', { mode: 'groble', message: GROBLE_MANAGED_MESSAGE });
    if (this.groble.links[planId]) return this.startGrobleCheckout(orgId, planId);
    if (sub.status === 'active' && sub.planId !== 'free') return this.changePlan(orgId, planId);
    if (!this.db.billingMethods.some((m) => m.organizationId === orgId)) {
      sub.pendingPlanId = planId;
      return this.respond(orgId, 'requires_payment_method', {
        registration: this.registration(orgId),
        message: this.provider.mode === 'mock' ? '모의 결제 mode입니다. POST /billing/method로 모의 카드를 등록하면 결제가 진행됩니다.' : '결제 수단을 등록해 주세요.',
      });
    }
    return this.activate(orgId, planId);
  }

  // 결제 수단을 등록 또는 변경한다. 대기 중인 플랜이 있으면 이어서 최초 결제를 진행한다.
  async registerMethod(orgId: string, authKey: string, customerKey?: string): Promise<BillingActionResponse> {
    const org = this.db.organizations.find((o) => o.id === orgId)!;
    if (customerKey && customerKey !== org.customerKey) throw new HttpError(403, 'customerKey가 로그인한 조직과 일치하지 않습니다.');
    if (this.provider.mode !== 'mock' && !authKey) {
      // test 또는 live mode에서는 브라우저가 카드 등록 창을 연 뒤에 /billing/confirm으로 authKey를 전달해야 한다
      return this.respond(orgId, 'requires_payment_method', { registration: this.registration(orgId), message: '카드 등록 창에서 결제 수단을 등록해 주세요.' });
    }
    const issued = await this.provider.issueBillingKey({ authKey: authKey || 'mock', customerKey: org.customerKey });
    const old = this.db.billingMethods.find((m) => m.organizationId === orgId);
    if (old) this.provider.deleteBillingKey(old.billingKey).catch(() => {});
    this.db.billingMethods = this.db.billingMethods.filter((m) => m.organizationId !== orgId);
    this.db.billingMethods.push({ organizationId: orgId, provider: this.provider.id, mode: this.provider.mode, billingKey: issued.billingKey, customerKey: org.customerKey, label: issued.label, createdAt: new Date().toISOString() });
    const sub = this.getSub(orgId);
    if (sub.pendingPlanId && sub.status !== 'active') return this.activate(orgId, sub.pendingPlanId);
    if (sub.status === 'past_due') return this.activate(orgId, sub.planId); // 결제 실패 상태에서는 새 결제 수단으로 다시 결제한다
    return this.respond(orgId, sub.status === 'active' ? 'active' : 'scheduled', { message: '결제 수단이 등록되었습니다.' });
  }

  async changePlan(orgId: string, planId: PlanId): Promise<BillingActionResponse> {
    const plan = PLANS.find((p) => p.id === planId);
    if (!plan) throw new HttpError(400, '존재하지 않는 요금제입니다.');
    if (plan.monthlyPrice === null) throw new HttpError(400, 'Enterprise 요금제는 별도 문의를 통해서만 변경할 수 있습니다.');
    const sub = this.getSub(orgId);
    if (sub.provider === 'groble' && sub.status !== 'cancelled' && sub.status !== 'none') return this.respond(orgId, 'external_action_required', { mode: 'groble', message: GROBLE_MANAGED_MESSAGE });
    if (sub.status !== 'active' || sub.planId === 'free') {
      if (planId === 'free') {
        Object.assign(sub, { planId: 'free', status: 'none', nextBillingDate: null, pendingPlanId: null, cancelAtPeriodEnd: false });
        return this.respond(orgId, 'active');
      }
      return this.subscribe(orgId, planId);
    }
    if (planId === sub.planId) {
      sub.pendingPlanId = null;
      sub.cancelAtPeriodEnd = false;
      return this.respond(orgId, 'active', { message: '현재 요금제를 유지합니다.' });
    }
    if (PLAN_RANK[planId] > PLAN_RANK[sub.planId]) {
      // 업그레이드: 즉시 결제하고 결제 주기를 새로 시작한다(일할 계산은 적용하지 않는다)
      return this.activate(orgId, planId);
    }
    // 다운그레이드: 다음 결제일부터 적용한다
    sub.pendingPlanId = planId;
    sub.cancelAtPeriodEnd = planId === 'free';
    return this.respond(orgId, 'scheduled', { message: '다음 결제일부터 변경된 요금제가 적용됩니다.' });
  }

  cancel(orgId: string): BillingActionResponse {
    const sub = this.getSub(orgId);
    // 그로블에는 외부에서 구독을 해지하는 API가 없으므로, 해지된 것처럼 처리하지 않고 안내만 한다
    if (sub.provider === 'groble' && sub.status !== 'cancelled' && sub.status !== 'none') return this.respond(orgId, 'external_action_required', { mode: 'groble', message: GROBLE_MANAGED_MESSAGE });
    if (sub.status === 'active' && sub.planId !== 'free') {
      sub.cancelAtPeriodEnd = true;
      sub.pendingPlanId = 'free';
      return this.respond(orgId, 'scheduled', { message: '다음 결제일에 구독이 해지되며, 그때까지는 계속 이용할 수 있습니다.' });
    }
    Object.assign(sub, { planId: 'free', status: 'cancelled', nextBillingDate: null, pendingPlanId: null, cancelAtPeriodEnd: false, cancelledAt: new Date().toISOString() });
    return this.respond(orgId, 'active', { message: '구독이 해지되었습니다.' });
  }

  payments(orgId: string): SubscriptionPayment[] {
    return this.db.subscriptionPayments.filter((p) => p.organizationId === orgId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  // 정기결제 scheduler. 결제일이 지난 구독을 처리한다. 결제 기간별 멱등성 key로 중복 실행을 방지한다.
  private running = false;
  async runDueBilling(now = new Date()): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    let processed = 0;
    try {
      for (const sub of this.db.subscriptions) {
        if (!sub.nextBillingDate || new Date(sub.nextBillingDate) > now) continue;
        if (sub.status !== 'active' && sub.status !== 'past_due') continue;
        if (sub.provider === 'groble') continue; // 그로블이 정기결제를 수행하므로 자체 scheduler는 청구하지 않는다
        processed += 1;
        const period = sub.nextBillingDate.slice(0, 10);
        const target = sub.pendingPlanId ?? sub.planId;
        if (sub.cancelAtPeriodEnd || target === 'free') {
          Object.assign(sub, { planId: 'free', status: 'cancelled', nextBillingDate: null, pendingPlanId: null, cancelAtPeriodEnd: false, cancelledAt: now.toISOString() });
          continue;
        }
        try {
          const payment = await this.chargePlan(sub.organizationId, target, period);
          if (payment.status === 'paid') {
            Object.assign(sub, { planId: target, status: 'active', pendingPlanId: null, nextBillingDate: addMonth(new Date(sub.nextBillingDate)), lastFailureReason: null, failedAttempts: 0 });
          } else {
            sub.status = 'past_due';
            sub.failedAttempts += 1;
            sub.lastFailureReason = payment.failReason;
            if (sub.failedAttempts >= 3) {
              // 3회 연속으로 실패하면 구독 권한을 회수한다
              Object.assign(sub, { planId: 'free', status: 'cancelled', nextBillingDate: null, pendingPlanId: null, cancelledAt: now.toISOString() });
            } else {
              sub.nextBillingDate = new Date(now.getTime() + 24 * 3600_000).toISOString(); // 하루 뒤에 다시 시도한다
            }
          }
        } catch (error) {
          sub.lastFailureReason = error instanceof Error ? error.message : String(error);
        }
      }
    } finally {
      this.running = false;
      if (processed) this.persist();
    }
    return processed;
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
