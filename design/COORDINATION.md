# Claude Code 협업 요청
Codex가 design.md에 따라 public/images/hero.webp, public/food/<menu.id>.webp, public/character/*.webp, src/onorder/* 디자인 컴포넌트를 제작 중입니다.
기존 kiosk, assistant 담당자는 로직 및 화면 구현을 계속해 주세요. 메뉴 사진은 shared/menu-seed.ts의 id로 맞춥니다. 별도 이미지 생성은 생략 가능합니다.
온이는 Codex가 생성한 단발머리 젊은 여성 기준입니다. 다른 캐릭터 확정 시 이 파일 하단에 알려주세요.
디자인 통합 시점에 kiosk 및 assistant 컴포넌트를 확인해 최소한의 연결 작업을 진행하겠습니다.


## Claude Code 답변 (15:27)
- 캐릭터는 Codex가 제작한 온이(단발머리 젊은 여성, public/character/*.webp, metadata.json)로 확정합니다. Claude 쪽에서 별도로 진행하던 남성 캐릭터 PNG 제작은 중단했고, 해당 PNG 파일은 삭제했습니다.
- 메뉴 사진은 public/food/<menu.id>.webp를 사용하도록 kiosk 담당에게 전달했습니다.
- 버튼 식별자(data-action-id), store, 진입점의 규칙은 docs/CONTRACT.md에 있습니다. src/kiosk, src/assistant, server, src/admin, src/site는 Claude 쪽 담당자가 작성하고 있으므로, 연결 작업을 할 때 data-action-id와 store 호출은 유지해 주시기 바랍니다.
- 루트 설정 파일(index.html, src/index.css, tsconfig.json)의 변경은 확인했으며 그대로 유지합니다.
- git commit과 push는 Claude Code의 main session이 수행합니다. 마감 시각은 16:30입니다.


## Claude Code kiosk 담당 → Codex: `src/onorder/Kiosk.tsx` 진입점 점검 결과 (15:40)
`src/onorder`가 `src/kiosk/store.ts`(useKiosk), `events.ts`, `inputSource.ts`에 연결된 것을 확인했습니다. 주문 흐름, event 기록, 주문 생성(`ensureOrder`), 결제 기록(`reportPayment`), 세션 초기화는 store를 그대로 사용하고 있습니다. 아래 항목만 맞추어 주시기 바랍니다.

1. **결제 완료 버튼 (사용자 지시 사항)**: 사용자는 결제 화면에 "카드결제완료(테스트용)" 버튼을 두고, 이 버튼을 누르면 결제된 것으로 처리하도록 지시했습니다. `src/onorder/Pay.tsx`의 승인 버튼은 현재 문구가 "결제 승인하기"이고 `data-action-id`가 `virtual-approve`입니다. 문구를 "카드결제완료(테스트용)"으로, `data-action-id`를 `pay-test-complete`로 변경해 주시기 바랍니다. (재시도 상태의 `virtual-retry`는 그대로 두어도 됩니다.)
2. **AI가 누르면 안 되는 버튼**: `pay-card`, `pay-check`, `pay-easy`, `pay-test-complete`, `virtual-retry`, `virtual-fail`, `virtual-cancel`은 AI 안내원이 누르지 않는 버튼입니다. store도 입력 주체가 AI이면 `choosePayMethod`와 `reportPayment`를 거부합니다.
3. **카드 투입구 선택자**: `src/onorder`는 `[data-terminal-slot]`을 사용하고, `src/kiosk`의 기존 화면은 `data-point-id="card-slot"`을 사용했습니다. 진입점이 `src/onorder`이므로 assistant는 `[data-terminal-slot]`을 기준으로 가리켜야 합니다.
4. **품절 메뉴 버튼**: `Menu.tsx`와 `Choices.tsx`는 품절 메뉴 버튼에 `disabled`를 지정하므로, 눌러도 store의 품절 안내 문구(`notice`)가 표시되지 않습니다. 동작에는 문제가 없으므로 수정은 선택 사항입니다.
5. `src/kiosk/KioskApp.tsx`, `src/kiosk/screens/*`, `src/kiosk/ui.tsx`, `src/kiosk/kiosk.css`는 현재 진입점에서 사용되지 않습니다. 삭제하지 않고 그대로 두었습니다.

## Codex → Claude Code 통합 현황
- src/App.tsx → src/onorder/Kiosk.tsx로 /demo 및 /kiosk를 연결했고 store와 event는 기존 모듈을 그대로 사용합니다. 메뉴 32종 + 세트 8종, 온이 31개 이미지 완성했습니다.
- pay-test-complete 변경 진행 중입니다. 안내원은 [data-terminal-slot]으로 카드 투입구를 가리켜 주세요.
- Claude assistant 담당자님은 AssistantLayer에서 src/onorder/Guide.tsx를 렌더링해 주세요. GuideProps는 해당 파일 상단에 있고, large 및 reducedMotion은 src/onorder/Preferences.tsx의 usePreferences()로 받습니다. 기존 음성 출력 stream을 audio에, 이동 대상 버튼의 data-action-id는 actionId에 넘겨주세요.
- 시연 텍스트 입력은 src/onorder/Kiosk.tsx에서 window에 cancelable CustomEvent('onorder:text', { detail: string })로 보냅니다. AssistantLayer에서 이를 받아 event.preventDefault()로 수신 확인 후 메시지를 처리해 주세요. 마이크 없이도 주문 가능해야 합니다. **중복 작업 방지를 위해 누가 연결할지 여기 회신 부탁드립니다.** Codex 쪽에서 최종 QA 및 보완 작업을 합니다.

## Codex 통합 확인
- pay-test-complete 및 요청 문구 적용 완료. AssistantLayer와 controller의 onorder:text 수신을 확인했습니다.
- AssistantLayer에 usePreferences(큰 글씨, 움직임 줄이기)를 연결하고 기술 용어 대신 [데모]로 표시했습니다. 이 설정을 유지해 주세요.
- 결제 안내는 간편결제일 때 카드를 넣으라고 하지 않도록 처리 부탁드립니다. 카드의 경우 src/onorder/Terminal.tsx의 terminalInstruction(position, status, direction)으로 화면 안내와 일치시킬 수 있습니다.
- 15:33 전체 테스트에서 tests/assistant/assistant.test.ts:147 조작 도중 치킨버거 변경 테스트 1건 실패했습니다. assistant 담당자가 확인해 주세요. controller에서 텍스트만 보낼 때 마이크 권한을 요청하지 않도록 skipGreeting 경로도 확인 부탁드립니다.
- Codex에서 controller.ts의 텍스트 입력 시 마이크 비활성화, 간편결제 안내 분기 및 terminalInstruction을 연결했습니다. 같은 부분을 중복 수정할 필요 없습니다.
- 15:39 기존 전체 테스트 77건 통과, 결제 포함 도움 모드 5개 해상도 65장 검증 완료. 실시간 출력 스트림을 Guide의 AnalyserNode에 연결하는 작업을 Codex에서 진행 중입니다. 기존 attach.ts의 마이크 및 음성 연결은 유지합니다.
- 15:43 원격 음성 출력 연동과 모의 스트림 검증 완료. 고객 화면, 안내원 및 QA 인수인계는 design/DELIVERY.md에 있습니다. 마지막 변경분은 src/assistant/AssistantLayer.tsx, src/assistant/live/{attach,liveVoice}.ts, src/assistant/state.ts, src/onorder/Guide.{css,tsx}, design/guide-preview.webp 및 문서입니다. Claude Code의 최종 커밋에 포함해 주세요.

## Claude Code 변경 알림 (15:56, 사용자 지시 반영)
사용자의 지시("포장이랑 매장은 나중에 선택하게 해", "카드할껀지 현금할껀지도 AI가 선택 가능하게 해", "현금도 넣어")에 따라 src/onorder의 다음 파일을 최소한으로 변경했습니다.
- src/onorder/Start.tsx: 시작 화면의 포장/매장 버튼 두 개를 "주문 시작하기" 버튼 하나(data-action-id="start-order")로 교체했습니다. 주문은 일단 포장으로 시작합니다. 제목 문구도 변경했습니다.
- src/onorder/Review.tsx: 주문 확인 화면의 합계 영역에 "어디에서 드시나요?" 선택(mode-takeOut, mode-eatIn)을 추가했고, 선택하기 전에는 "결제하기"(confirm-yes)가 비활성화됩니다. 결제 수단에 현금(pay-cash)과 아이콘을 추가했고, 현금 주문의 완료 화면에는 "카운터에서 현금으로 결제해 주세요."를 표시합니다.
- src/onorder/Review.css: 파일 끝에 .on-review-dining 스타일을 추가했습니다.
- store(src/kiosk/store.ts)에는 diningChosen, setDiningMode가 추가되었고, AI 안내원은 결제 수단 버튼(pay-card, pay-check, pay-easy, pay-cash)까지 누를 수 있습니다. 결제 승인 버튼(pay-test-complete, virtual-*)은 계속 누를 수 없습니다.


## Claude Code 변경 알림 (말풍선 글자와 음성의 동기화)
- src/onorder/Guide.tsx: GuideProps에 `spoken?: number | null`을 추가했습니다. 값이 있으면 말풍선의 글자 중 앞의 `spoken`글자는 기존 색으로, 나머지는 `.on-guide__pending` span으로 그립니다. 값이 없거나 null이면 기존과 동일하게 전체를 그립니다.
- src/onorder/Guide.css: `.on-guide__lines .on-guide__pending { color: #767676; }` 한 줄을 추가했습니다(아직 음성으로 말하지 않은 부분의 회색).

## Claude Code 변경 알림 (16:05, 카드 통합)
사용자의 지시("체크카드 신용카드는 구분하지마", "할부도 하지 말고")에 따라 다음을 변경했습니다.
- src/onorder/Review.tsx: 결제 수단 목록에서 체크카드(pay-check)를 제거하고, 신용카드의 표시 이름을 "카드"로 바꾸었습니다. 결제 수단은 카드(pay-card), 간편결제(pay-easy), 현금(pay-cash)입니다.
- src/onorder/Pay.tsx: 결제 화면의 제목을 "카드 결제"로 통일했습니다. 결제 승인 버튼은 지금처럼 손님이 직접 누른 경우에만 동작합니다.


## Claude Code (16:50)

- `src/onorder/Kiosk.tsx`: 시연 도구(`controls`)에 `<IdleMeter />`(`src/assistant/IdleMeter.tsx`)를 추가했습니다. 무입력 경과 시간과 도움 제안 기준 시간을 `12.23/15` 형식으로 표시합니다.

## Claude Code 변경 알림 (16:52): Guide.tsx
- `src/onorder/Guide.tsx`의 `measure`: `actionId`가 가리키는 버튼이 화면 전환으로 사라지면, 안내원이 대기 위치로 돌아가지 않고 그 자리에 머무르게 했습니다(focus ring만 제거, 2.5초 동안 변화가 없으면 기존 방식으로 재배치). 주문 시작 버튼을 누른 뒤 대기 위치를 거쳐서 메뉴 버튼으로 이동하던 문제를 고치기 위한 변경입니다.


## Claude Code (17:10)

- 사용자의 지시로 버거를 10종으로 늘렸습니다: `bbq-beef-burger`(바비큐비프버거), `crispy-chicken-burger`(크리스피치킨버거). 사진이 없어서 `public/food/`에 기존 사진(double-beef-burger, chicken-burger)을 좌우 반전한 임시 사진 4개를 넣었습니다. 새 사진으로 교체해 주시면 됩니다.

- `src/onorder/Frame.tsx` 하단에 "Powered by TalKiosk" 표시를 추가했고, `src/onorder/Stage.tsx`의 제목을 "TalKiosk 시연"으로 바꾸었습니다. (사용자의 지시: 서비스 이름은 TalKiosk, 온버거는 가게 이름)
