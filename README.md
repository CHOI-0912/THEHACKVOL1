# 온오더 (OnOrder)

> 누구나 편하게, 말 한마디로 주문하세요.

노약자와 디지털 취약계층이 키오스크를 쉽게 사용할 수 있도록 돕는 실시간 AI 주문 서비스입니다.
사용자가 매장 직원과 대화하듯이 주문하면, AI 안내원 "온이"가 키오스크 화면 위를 이동하면서 실제 버튼을 가리키고 누릅니다.
사용자는 언제든지 직접 터치하거나 안내원의 말을 끊고 주문을 변경할 수 있습니다.

THE HACK VOL.1 VENTURE TRACK B조 출품작입니다.

## 로컬 실행 방법

Node.js 22 이상이 필요합니다.

```bash
npm install
cp .env.example .env   # 값을 채우지 않아도 데모 mode로 동작합니다
npm run dev
```

- 키오스크 체험: http://localhost:5173/demo
- 서비스 홈페이지: http://localhost:5173/
- 매장 관리자: http://localhost:5173/admin (데모 관리자로 진입하는 버튼이 있습니다)
- 서비스 운영자: http://localhost:5173/platform

`npm run dev`는 Express 서버(8787)와 Vite(5173)를 함께 실행합니다.

## 환경변수

모든 key는 서버에서만 사용하며 브라우저에 전달되지 않습니다. 전체 목록과 설명은 `.env.example`에 있습니다.

| 변수 | 용도 | 값이 없을 때 |
|---|---|---|
| `OPENAI_API_KEY` | AI 안내원 | 규칙 기반의 데모 해석기로 동작하며, 화면에 데모 mode임을 표시 |
| `OPENAI_TERRA_MODEL` | 누를 버튼을 JSON으로 출력하는 모델 | `gpt-6.1-terra` |
| `OPENAI_REALTIME_MODEL` | 실시간 음성(WebRTC) 모델 | `gpt-live-1.2` |
| `OPENAI_TTS_MODEL`, `OPENAI_TTS_VOICE` | 안내원의 음성 합성 | `gpt-4o-mini-tts`, `coral` |
| `GROBLE_LINK_STANDARD`, `GROBLE_LINK_PRO` | 요금제별 그로블 결제창 link | 모의 결제로 동작 |
| `GROBLE_WEBHOOK_SECRET` | 그로블 webhook의 서명 검증 | webhook을 거부 |

모델이나 key를 교체할 때에는 `.env`의 값만 변경하면 됩니다.

## AI 안내원의 동작 방식

1. 키오스크의 화면 상태(현재 화면, 장바구니, 누를 수 있는 버튼의 ID 목록)를 구조화된 데이터로 서버에 전달합니다. 화면을 이미지로 분석해서 좌표를 추측하지 않습니다.
2. 서버가 Terra 모델에게 화면 상태와 사용자의 말을 전달하면, 모델은 `{ say, actions: [{ press: "<버튼 ID>" }], continue }` 형식의 JSON을 출력합니다. system prompt는 `server/ai/systemPrompt.ts`에 있습니다.
3. 서버는 현재 화면에 존재하지 않는 버튼과 결제 버튼을 응답에서 제거합니다. AI에게는 결제 승인 권한이 없습니다.
4. 브라우저의 Action Executor가 `data-action-id`로 실제 버튼을 찾아서, 안내원을 그 위치로 이동시키고 가리킨 뒤에 실제로 누릅니다. 사용자가 새로 말하거나 직접 터치하면 진행 중인 작업을 중단하고 최신 화면 상태로 다시 계획합니다.
5. 도움 모드에서는 GPT-Live(`gpt-live-1.2`)에 WebRTC로 연결해서 실시간 음성 대화를 시도하고, 판단은 Terra 모델에게 위임합니다. 연결되지 않으면 OpenAI 음성 합성과 글 입력으로 동일한 주문 제어가 동작합니다.

금액은 AI가 계산하지 않고 `shared/pricing.ts`가 메뉴 데이터를 기준으로 계산하며, 주문을 생성할 때 서버가 다시 계산합니다.

## 결제

- **키오스크의 고객 결제**: 실제 결제를 연동하지 않았습니다. 카드 투입구를 안내하는 화면에서 "카드결제완료(테스트용)" 버튼을 누르면 결제된 것으로 처리합니다.
- **B2B 구독 결제(그로블)**: 요금제를 선택하면 그로블 결제창으로 이동하고, 그로블이 보내는 서명된 webhook(`POST /api/webhooks/groble`)을 서버가 검증한 뒤에만 구독 권한을 부여합니다. 브라우저가 돌아왔다는 사실만으로는 권한을 부여하지 않습니다.
  1. 그로블(https://www.groble.im)에서 Pro 기본형을 시작하고, 요금제별로 정기결제 결제창을 생성합니다.
  2. 결제창 link를 `GROBLE_LINK_STANDARD`, `GROBLE_LINK_PRO`에 넣습니다.
  3. 그로블의 연동 설정에서 webhook 주소(HTTPS)를 등록하고, 발급된 secret을 `GROBLE_WEBHOOK_SECRET`에 넣습니다.
  4. 실제 결제를 받으려면 그로블의 판매자 인증과 상품 검수가 완료되어야 합니다.
- link가 설정되지 않으면 모의 결제로 동작하며, 화면에 결제 mode를 표시합니다.

## 구조

```
shared/      프론트엔드와 서버가 함께 사용하는 타입, 금액 계산, 예시 메뉴 32종
server/      Express 서버, 데모 저장소, AI(Terra, GPT-Live, 음성 합성), 구독 결제, 통계
supabase/    PostgreSQL schema와 매장별 접근 정책(RLS)
src/onorder  키오스크 화면 디자인
src/kiosk    주문 상태(store), event 기록
src/assistant AI 안내원(Action Executor, 도구, 캐릭터, 도움 제안, 실시간 음성)
src/admin    매장 관리자 페이지
src/site     홈페이지, 요금제, 로그인, 운영자 페이지
```

모듈 사이의 규칙은 `docs/CONTRACT.md`에, 명세 원문은 `개발명세.md`와 `design.md`에 있습니다.

## 테스트

```bash
npm run typecheck
npm test
```

## 배포

`npm run build`로 프론트엔드를 build하고, `npm start`로 서버를 실행합니다. 마이크와 WebRTC는 HTTPS 또는 localhost에서만 동작하며, 그로블 webhook을 받으려면 공개된 HTTPS 주소가 필요합니다.

## 구현 현황

해커톤의 제한 시간 안에 제작했기 때문에, 구현되지 않았거나 검증되지 않은 부분을 아래에 명시합니다.

- Supabase 저장소 연결은 구현되지 않았습니다. schema와 접근 정책 파일은 작성되어 있지만 실제 project에 적용해 보지 못했으며, 현재는 파일로 보존되는 데모 저장소로 동작합니다.
- 그로블 결제는 직접 서명한 예시 webhook으로만 test했고, 실제 결제로는 검증하지 못했습니다.
- 토스페이먼츠 자동결제 adapter는 코드만 작성되어 있으며, 실제 key로 호출해 보지 못했습니다.
- 실제 오프라인 카드 단말기는 연동하지 않았습니다.
