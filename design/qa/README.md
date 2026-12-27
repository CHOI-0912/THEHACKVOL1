# 온오더 키오스크 브라우저 검사

저장소 루트에서 Node 24, Playwright, Chrome으로 실행합니다. 이 컴퓨터에서는 아래 명령을 사용합니다.

```powershell
$node = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe"
& $node design/qa/kiosk.mjs --serve
```

기본 검사에서는 Vite의 실제 `/demo` 화면을 열고 요청을 브라우저에서 가로채 서버 쓰기와 외부 음성 연결을 막습니다. 메뉴와 가격 계산은 프로젝트의 시드와 공통 가격 함수를 그대로 사용합니다. 주문이나 결제 성공 화면은 모의 응답에 대한 UI 검사입니다.

| 실행 인자 | 동작 |
| --- | --- |
| `--serve` | 임시 Vite 서버를 127.0.0.1에서 열고 검사 종료 후 닫습니다. 생략하면 `QA_ORIGIN` 또는 `http://localhost:5173`을 사용합니다. |
| `390x844 1080x1920` | 해당 해상도만 검사합니다. 생략하면 다섯 해상도를 순차 검사합니다. |
| `--guide-only` | 메뉴에서 안내원 컴포넌트의 등장, 가리키기, 입 모양 검사를 마치면 종료합니다. |
| `--skip-guide` | 안내원 컴포넌트 단독 검사를 건너뜁니다. |
| `--assistance` | 도움 제안 대기를 2초로 설정하고 실제 데모 안내원과 텍스트 주문을 검사합니다. |
| `--preview` | 단독 개발용으로 Experience 화면만 Vite에서 엽니다. |
| `--local-demo` | `/api/health`가 demo DB와 mock 결제를 보고할 때만 로컬 서버에 세션과 모의 주문 기록을 남깁니다. |

`results/<해상도>/`에 PNG와 화면별 판정 `report.json`이 생성됩니다. 안내원 단독 검사는 `results/guide`, 도움 제안 검사는 `results/assistance`에 저장됩니다. `summary.json`은 마지막 실행 범위의 요약입니다. 페이지 오류, 이미지 디코딩 실패, 잘림이나 겹침 후보가 있으면 종료 코드가 1입니다. 겹침은 사각형 기반이라 실제 텍스트나 사진이 가려지는지는 PNG를 열어 확인하세요.

04~06번 안내원 검사는 메뉴에 실제 Guide 컴포넌트를 추가하고 첫 메뉴를 가리킨 뒤 Web Audio의 음소거된 합성 신호로 네 가지 입 모양을 확인합니다. 움직이는 구간 약 700ms 동안 requestAnimationFrame 간격과 평균 FPS를 기록합니다. 외부 AI 발화, 마이크, 실물 단말기, 전체 주문 구간의 성능은 이 검사로 검증할 수 없습니다.
