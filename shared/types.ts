// 프론트엔드와 백엔드가 함께 사용하는 핵심 타입. 필드를 추가하는 것은 가능하지만, 기존 필드의 이름과 의미는 변경하지 않는다.

export const DEMO_STORE_ID = 'demo-store';

export type CategoryId = 'recommend' | 'burger' | 'chicken' | 'side' | 'drink' | 'dessert';

export interface Category {
  id: CategoryId | string;
  name: string;
  sortOrder: number;
}

export interface MenuOption {
  id: string; // 예: 'no-onion', 'add-cheese'
  name: string;
  priceDelta: number;
}

export interface MenuItem {
  id: string;
  storeId: string;
  name: string;
  category: CategoryId | string; // 'recommend'는 가상 카테고리이며 recommended=true인 메뉴를 표시한다
  image: string; // URL 경로. 예: /menu/bulgogi-burger.png
  price: number; // 단품 가격(원)
  description: string;
  easyDescription?: string; // 접근성 모드에서 표시하는 쉬운 한국어 설명
  ingredients: string[];
  allergens: string[];
  spicyLevel: 0 | 1 | 2 | 3;
  softness: 1 | 2 | 3; // 3이 가장 부드러움
  setAvailable: boolean;
  setPriceDelta: number; // 세트를 선택할 때 추가되는 금액(기본 사이드와 기본 음료 포함)
  options: MenuOption[];
  soldOut: boolean;
  recommended: boolean;
  // 세트의 사이드 또는 음료로 선택될 때 추가되는 금액 (side, drink 카테고리 메뉴에만 해당)
  setUpcharge?: number;
  isDefaultSetSide?: boolean;
  isDefaultSetDrink?: boolean;
  tags?: string[]; // 추천에 사용하는 음식 특성. 예: 'beef', 'filling', 'hot', 'cold'
}

export interface CartLine {
  lineId: string;
  itemId: string;
  isSet: boolean;
  sideId?: string;
  drinkId?: string;
  optionIds: string[];
  quantity: number;
}

export type Screen =
  | 'start'
  | 'menu'
  | 'set' // 단품/세트 선택
  | 'side'
  | 'drink'
  | 'options'
  | 'cart'
  | 'confirm' // 최종 주문 확인
  | 'payMethod'
  | 'payment'
  | 'done';

export type DiningMode = 'eatIn' | 'takeOut';
export type PayMethod = 'card' | 'check' | 'easy' | 'cash'; // cash는 키오스크에서 받지 않고 카운터에서 결제한다
export type InputSource = 'user' | 'ai';

export type PaymentStatus = 'idle' | 'waiting' | 'processing' | 'success' | 'failed' | 'cancelled';

export interface Draft {
  itemId: string;
  isSet: boolean | null;
  sideId?: string;
  drinkId?: string;
  optionIds: string[];
  quantity: number;
}

// AI에게 전달하는 구조화된 화면 상태
export interface KioskSnapshot {
  screen: Screen;
  revision: number;
  category: string;
  diningMode: DiningMode | null;
  diningChosen?: boolean; // 주문 확인 화면에서 포장 또는 매장 식사를 직접 선택했는지 여부
  visibleItems: { id: string; name: string; position: number; price?: number; priceDelta?: number; soldOut?: boolean }[];
  selectedItem: (Draft & { name: string }) | null;
  cart: (CartLine & { name: string; linePrice: number })[];
  totalPrice: number;
  previousScreens: Screen[];
  availableActions: string[]; // 현재 화면에 존재하는 data-action-id 목록
  helpMode: boolean;
}

export type OrderStatus = 'pending_payment' | 'paid' | 'preparing' | 'completed' | 'cancelled';

export interface OrderItem {
  itemId: string;
  name: string;
  isSet: boolean;
  sideName?: string;
  drinkName?: string;
  optionNames: string[];
  quantity: number;
  unitPrice: number;
  linePrice: number;
}

export interface Order {
  id: string;
  storeId: string;
  orderNumber: number;
  createdAt: string;
  diningMode: DiningMode;
  items: OrderItem[];
  totalPrice: number; // 서버가 메뉴 데이터를 기준으로 다시 계산한 금액
  paymentStatus: 'pending' | 'approved' | 'failed' | 'cancelled';
  payMethod?: PayMethod;
  status: OrderStatus;
  aiUsed: boolean;
  durationSec: number;
  sessionId: string;
  isDemoSeed?: boolean; // 예시 데이터 여부
}

export const EVENT_TYPES = [
  'session_start',
  'screen_view',
  'user_touch',
  'idle_detected',
  'help_offered',
  'help_accepted',
  'voice_started',
  'voice_ended',
  'ai_action',
  'ai_interrupted',
  'cart_updated',
  'order_confirmed',
  'payment_started',
  'payment_completed',
  'order_abandoned',
  'session_end',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface InteractionEvent {
  id?: string;
  storeId: string;
  sessionId: string;
  type: EventType;
  screen?: Screen;
  actionId?: string;
  source?: InputSource;
  at: string; // ISO 시각
  data?: Record<string, unknown>;
  isDemoSeed?: boolean;
}

export type TerminalPosition = 'bottom-center' | 'bottom-left' | 'bottom-right' | 'side-right' | 'side-left';

export interface StoreSettings {
  storeId: string;
  storeName: string;
  logoText: string;
  themeColor: string;
  characterId: string;
  voice: string;
  voiceSpeed: number;
  idleHelpSeconds: number; // 기본값 15
  revisitThreshold: number; // 30초 이내에 동일 화면을 방문한 횟수. 기본값 3
  bounceThreshold: number; // 두 화면 사이를 왕복한 횟수. 기본값 2
  repeatTapThreshold: number; // 10초 이내에 진행되지 않는 입력의 횟수. 기본값 3
  helpCooldownSeconds: number; // 도움을 거절한 뒤 다시 제안하지 않는 시간. 기본값 60
  accessibilityFontScale: number; // 기본값 1.35
  terminalPosition: TerminalPosition;
  terminalDirection?: 'up' | 'down' | 'left' | 'right'; // 미지정 시 단말기 위치에 따라 자동 결정
  receiptPosition: TerminalPosition;
  resetSeconds: number; // 주문 완료 후 초기 화면으로 복귀하는 시간
  aiDailyLimitMinutes: number;
}

export type PlanId = 'free' | 'standard' | 'pro' | 'enterprise';

export interface Plan {
  id: PlanId;
  name: string;
  monthlyPrice: number | null; // null이면 별도 문의
  maxKiosks: number;
  aiMinutesPerMonth: number;
  features: string[];
}

export type PaymentMode = 'mock' | 'test' | 'live' | 'groble'; // groble: 그로블 결제창 link와 webhook으로 처리하는 구독 결제

export interface Subscription {
  organizationId: string;
  planId: PlanId;
  status: 'active' | 'past_due' | 'cancelled' | 'none';
  nextBillingDate: string | null;
  cancelAtPeriodEnd: boolean;
  billingMethodLabel: string | null; // 예: '모의 카드 **** 1234'. 카드번호 전체는 저장하지 않는다
  paymentMode: PaymentMode;
}

export interface HealthInfo {
  ai: 'live' | 'demo'; // OPENAI_API_KEY의 존재 여부
  db: 'supabase' | 'demo';
  payments: PaymentMode;
  aiModel: string;
}
