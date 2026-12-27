// REST API 응답 형식. 프론트엔드에서는 `import type { ... } from '../../server/api-types'`로 타입만 가져와서 사용할 수 있다.
import type { Order, PaymentMode, Plan, PlanId, Screen, Subscription } from '../shared/types';

// 통계 API는 query `source=all|measured|seed`를 지원한다. 기본값은 all이다.
export type StatSource = 'all' | 'measured' | 'seed';

export interface DashboardResponse {
  source: StatSource;
  measuredOrderCount: number; // 실제 키오스크에서 발생한 주문의 수
  seedOrderCount: number; // 예시 데이터(isDemoSeed) 주문의 수
  todaySales: number;
  todayOrders: number;
  avgOrderValue: number;
  avgDurationSec: number;
  aiUsageRate: number | null; // 0~1. 주문이 없으면 null
  aiInterventions: number; // 오늘 발생한 ai_action event의 수
  completionRate: number | null; // 0~1. 세션이 없으면 null
  hourly: { hour: number; orders: number; sales: number }[]; // 0~23시
  topMenu: { itemId: string; name: string; quantity: number; sales: number }[];
  recentOrders: Order[];
}

export interface GroupStats {
  sessions: number;
  completedOrders: number;
  avgDurationSec: number | null;
  medianDurationSec: number | null;
  avgTouches: number | null;
  completionRate: number | null;
  abandonRate: number | null;
}

export interface AnalyticsResponse {
  source: StatSource;
  measuredSessionCount: number;
  seedSessionCount: number;
  touch: GroupStats; // 일반 터치 주문 세션
  ai: GroupStats; // AI 보조 주문 세션
  helpOffered: number;
  helpAccepted: number;
  helpAcceptRate: number | null;
  aiActions: number; // AI 대리 조작 횟수
  aiInterruptions: number; // 음성 주문 수정(끼어들기) 횟수
  screenDwell: { screen: Screen; avgSec: number; totalSec: number; views: number }[];
  mostStuckScreen: Screen | null;
  revisitScreens: { screen: Screen; revisits: number }[];
  hourlyAi: { hour: number; aiSessions: number; touchSessions: number }[];
  funnel: { step: Screen; sessions: number }[];
  dwellHeatmap: { screen: Screen; hour: number; avgSec: number }[];
  dailyCompletion: { date: string; sessions: number; completionRate: number | null }[];
  aiTotalSeconds: number;
  aiTotalCost: number; // 추정 비용(USD)
  aiCostPerSession: number | null;
}

export interface SubscriptionView extends Subscription {
  pendingPlanId: PlanId | null; // 다음 결제일에 적용될 플랜(다운그레이드 예약) 또는 결제 수단 등록을 기다리는 플랜
  lastFailureReason: string | null;
}

export interface SubscriptionPayment {
  id: string;
  organizationId: string;
  planId: PlanId;
  amount: number;
  status: 'paid' | 'failed' | 'refunded';
  mode: PaymentMode;
  createdAt: string;
  idempotencyKey: string;
  paymentKey: string | null;
  receiptUrl: string | null;
  failReason: string | null;
  period: string; // 결제 대상 기간의 시작일(YYYY-MM-DD)
}

// POST /billing/subscribe, /billing/change-plan, /billing/method, /billing/confirm 의 응답
export interface BillingActionResponse {
  // pending_checkout: 그로블 결제창으로 이동해야 함(결제가 webhook으로 확인되기 전에는 구독이 활성화되지 않는다)
  // external_action_required: 그로블에서 직접 진행해야 하는 작업(해지, 요금제 변경)
  status: 'active' | 'requires_payment_method' | 'payment_failed' | 'scheduled' | 'pending_checkout' | 'external_action_required';
  mode?: 'groble';
  checkoutUrl?: string; // 그로블 결제창 link
  ref?: string;
  paymentMode: PaymentMode;
  subscription: SubscriptionView;
  payment?: SubscriptionPayment;
  message?: string;
  // test 또는 live mode에서 카드 등록 창을 열 때 필요한 값. mock mode에서는 포함되지 않는다.
  registration?: { provider: string; clientKey: string; customerKey: string };
}

export interface PlatformOverview {
  totalStores: number;
  activeStores: number;
  kiosks: number;
  mrr: number;
  planCounts: Record<PlanId, number>;
  churnRate: number | null;
  failedPayments: SubscriptionPayment[];
  aiByStore: { storeId: string; storeName: string; seconds: number; estimatedCost: number }[];
  totalAiCost: number;
  includesDemoSeed: boolean;
}

export interface PlatformStoreRow {
  storeId: string;
  storeName: string;
  organizationId: string;
  ownerEmail: string | null;
  planId: PlanId;
  subscriptionStatus: Subscription['status'];
  kiosks: number;
  serviceActive: boolean;
  isDemoSeed: boolean;
}

export interface PlansResponse {
  plans: Plan[];
  paymentMode: PaymentMode;
  provider: string;
}
