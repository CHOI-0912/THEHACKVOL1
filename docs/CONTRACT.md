# 온오더 모듈 간 계약 (구현자 공통 규칙)

여러 구현자가 동시에 작업하므로, 아래의 소유 범위와 계약을 준수해야 합니다.
명세 원문은 사용자가 작성할 예정인 `개발명세.md`에 정리됩니다.

## 구조

단일 npm package입니다. `npm run dev`는 Express 서버(8787)와 Vite(5173)를 함께 실행하며, Vite가 `/api`를 서버로 proxy합니다.
import alias: `@shared/*` → `shared/*`, `@/*` → `src/*`. 스타일은 Tailwind CSS 3을 사용합니다(`brand.red`, `brand.yellow`, `brand.dark`, `navy`).
설치되어 있는 package: react, react-router-dom, zustand, framer-motion, recharts, lucide-react, express, cors, @supabase/supabase-js, vitest, tsx.
package를 추가로 설치해야 한다면 최소한으로 설치하고 최종 보고에 명시합니다.

## 소유 범위 (자신의 범위 바깥에 있는 파일은 수정하지 않음)

| 구현자 | 소유 경로 |
|---|---|
| kiosk | `src/kiosk/**`, `shared/menu-seed.ts`, `public/menu/**` |
| assistant | `src/assistant/**`, `tests/assistant/**` |
| server | `server/**`, `supabase/**`, `.env.example`, `tests/server/**` |
| admin-site | `src/admin/**`, `src/site/**`, `src/lib/api.ts` |
| main session | 루트 설정 파일, `src/App.tsx`, `src/main.tsx`, `shared/types.ts`, `shared/pricing.ts`, `docs/**`, `README.md`, git |

`shared/types.ts`에 필드를 추가해야 하는 경우에는 기존 필드를 변경하지 않고 추가만 하며, 수정하기 직전에 파일을 다시 읽습니다.
git commit과 push는 main session만 수행합니다.

## 진입점 (default export)

- `src/kiosk/KioskApp.tsx`: `props { storeId: string; demo?: boolean }`. 내부에서 `src/assistant/AssistantLayer.tsx`(default export, props 없음)를 키오스크 frame의 최상위 요소(`id="kiosk-root"`, `position: relative`) 안에 render합니다.
- `src/admin/AdminApp.tsx`: `/admin/*` 하위 route(대시보드, orders, menu, analytics, settings, billing)를 직접 처리합니다.
- `src/site/HomePage.tsx`, `PricingPage.tsx`, `LoginPage.tsx`, `SignupPage.tsx`, `PlatformPage.tsx`

## 키오스크 store (`src/kiosk/store.ts`, zustand, `export const useKiosk`)

상태: `storeId, menu, categories, settings, screen, history: Screen[], diningMode, category, draft: Draft | null, cart: CartLine[], helpMode, revision, sessionId, payMethod, paymentStatus, orderNumber, aiUsed`.
action (모두 동기 함수이며, 상태를 변경하면 `revision`을 1 증가시킵니다):
`start(mode)`, `selectCategory(id)`, `selectItem(itemId)`, `chooseSet(isSet)`, `selectSide(id)`, `selectDrink(id)`, `toggleOption(optionId)`, `finishOptions()`, `setDraftQuantity(n)`, `addDraftToCart()`, `removeLine(lineId)`, `setLineQuantity(lineId, n)`, `updateLine(lineId, patch)`, `goBack()`, `goHome()`, `openCart()`, `requestConfirmation()`, `confirmOrder()`, `choosePayMethod(m)`, `setHelpMode(on)`, `resetSession()`, `getSnapshot(): KioskSnapshot`.
각 action은 `{ success: boolean; error?: string; screen: Screen; revision: number }`를 반환하며, 존재하지 않는 메뉴와 품절 메뉴를 거부합니다.
주문 흐름: start → menu → set(세트 가능 메뉴만) → side → drink → options(옵션이 있는 메뉴만) → 장바구니에 추가 후 menu → cart → confirm → payMethod → payment → done.

## data-action-id 규칙 (assistant는 이 ID로 실제 버튼을 찾아서 누름)

조작할 수 있는 모든 버튼에는 `data-action-id`를 부여합니다. assistant는 고정 좌표를 사용하지 않고 `getBoundingClientRect`로 위치를 계산한 뒤, 실제 요소를 click합니다.

- `mode-eatIn`, `mode-takeOut`
- `category-<categoryId>`
- `item-<itemId>`
- `choice-single`, `choice-set`
- `side-<itemId>`, `drink-<itemId>`
- `option-<optionId>`, `options-done`
- `draft-qty-plus`, `draft-qty-minus`
- `cart-open`, `cart-line-<lineId>-plus`, `cart-line-<lineId>-minus`, `cart-line-<lineId>-remove`
- `order-button`(최종 확인 화면으로 이동), `confirm-yes`, `confirm-edit`
- `pay-card`, `pay-check`, `pay-easy`
- `nav-back`, `nav-home`, `help-button`

입력 주체는 `src/kiosk/inputSource.ts`의 `withAiSource(fn)`과 `currentSource()`로 구분합니다. assistant가 버튼을 누를 때에는 `withAiSource(() => el.click())`을 사용하고, store는 `currentSource()`를 event에 기록합니다.
event는 `src/kiosk/events.ts`의 `logEvent(type, data?)`로 기록합니다.
AI에게는 결제 승인 권한이 없습니다. assistant는 `pay-*` 버튼과 가상 단말기의 승인 버튼을 누르지 않습니다.

## REST API (`/api` 하위, JSON)

인증은 `Authorization: Bearer <token>`을 사용합니다. 매장 관리자 API는 서버가 매장 소속 여부를 검증합니다.

- `GET /health` → `HealthInfo`
- `POST /auth/signup {email, password, storeName}`, `POST /auth/login {email, password}`, `POST /auth/demo-login {role?: 'owner' | 'platform'}` → `{ token, user: {id, email, role}, stores: [{id, name}] }`, `GET /auth/me`
- 공개: `GET /stores/:storeId/kiosk-config` → `{ menu: MenuItem[], categories: Category[], settings: StoreSettings }`
- 키오스크: `POST /stores/:id/sessions` → `{ sessionId }`, `POST /stores/:id/events { events: InteractionEvent[] }`, `POST /stores/:id/orders { sessionId, diningMode, cart: CartLine[], aiUsed, durationSec }` → `Order`(서버가 금액을 다시 계산), `POST /stores/:id/orders/:orderId/payment { payMethod, result: 'approved' | 'failed' | 'cancelled' }` → `Order`
- AI: `POST /stores/:id/realtime/session` → 실시간 음성 연결에 필요한 임시 인증 정보. API key가 없으면 `503 { demo: true }`. `POST /stores/:id/ai-usage { sessionId, seconds, estimatedCost }`
- 관리자: `GET|POST /stores/:id/menu`, `PUT|DELETE /stores/:id/menu/:itemId`, `GET|PUT /stores/:id/settings`, `GET /stores/:id/orders?from&to&status&ai`, `PATCH /stores/:id/orders/:orderId { status }`, `GET /stores/:id/orders.csv`, `GET /stores/:id/dashboard`, `GET /stores/:id/analytics`, `GET /stores/:id/kiosks`
- 구독: `GET /plans`, `GET /billing/subscription`, `POST /billing/subscribe { planId }`, `POST /billing/confirm { authKey, customerKey }`, `POST /billing/change-plan { planId }`, `POST /billing/cancel`, `POST /billing/method`, `GET /billing/payments`, `POST /webhooks/payments`
- 운영자(role이 platform인 사용자만): `GET /platform/overview`, `GET /platform/stores?q`, `PATCH /platform/stores/:id/subscription`, `GET /platform/errors`
- `POST /demo/reset`

응답에 포함되는 예시 데이터에는 `isDemoSeed: true`를 표시하고, 통계 응답은 실제로 측정한 데이터와 예시 데이터를 구분할 수 있어야 합니다.

## 공통 원칙

- 환경변수가 없어도 데모 모드로 전체 흐름이 동작해야 하며, 화면에 데모 모드임을 표시합니다.
- 구현되지 않은 기능을 구현된 것처럼 표시하지 않습니다. 미리 작성한 문장을 실제 AI 응답처럼 위장하지 않습니다.
- 결제 서비스는 provider adapter interface로 분리합니다. 사용자가 지정한 결제 서비스가 아직 확정되지 않았기 때문입니다.
- 마감 시각이 촉박하므로, 동작하는 핵심 흐름을 먼저 완성한 뒤에 세부 기능을 추가합니다.
