# 온오더(OnOrder) 안내원 캐릭터 디자인 brief

## 서비스 맥락

온오더는 노약자와 디지털 취약계층이 패스트푸드 키오스크를 쉽게 사용할 수 있도록 돕는 웹 서비스입니다.
2D 안내원 캐릭터가 키오스크 화면 위를 이동하면서 버튼을 가리키고 누르며, 사용자와 음성으로 대화합니다.
키오스크 화면은 세로형 9:16(기준 해상도 1080×1920)이고, 브랜드 색상은 레드(#DA291C 계열), 옐로(#FFC72C 계열), 화이트입니다.
매장 브랜드는 가상의 독자적인 패스트푸드 브랜드이므로, 실제로 존재하는 브랜드의 로고나 캐릭터를 연상시키면 안 됩니다.

## 캐릭터 요구 사항

- 친절한 패스트푸드 매장 직원 형태의 2D 캐릭터
- 빨간색과 노란색 계열의 유니폼, 매장 모자, 명찰
- 밝고 친절한 표정, 부드러운 인상
- 지나치게 유아적이지 않은 디자인 (3~4등신, 굵고 선명한 외곽선, 알아보기 쉬운 손동작)
- 전신이 보이는 구도, 투명 배경
- 화면에서는 높이 약 260~360px로 표시되므로, 작은 크기에서도 표정과 손동작이 구분되어야 함
- 3D 렌더링처럼 보이지 않는 플랫 일러스트 화풍

## 1단계 작업 (지금 수행할 작업)

기준 캐릭터(master character)를 확정하기 위해서 `idle` 상태의 시안을 3종 제작합니다.

- 시안 A, B, C는 화풍과 비율은 동일하게 유지하고, 인물의 인상(성별, 헤어스타일, 연령대)만 서로 다르게 합니다.
- 형식: 투명 배경 PNG, 1024×1024, 캐릭터는 정면을 바라보고 발이 캔버스 하단 중앙에 위치
- 저장 경로: `design/character/drafts/idle_A.png`, `idle_B.png`, `idle_C.png`
- 각 시안의 특징을 `design/character/drafts/README.md`에 두세 줄씩 기록합니다.
- `design/character/` 바깥의 파일은 생성하거나 수정하지 않습니다. git commit도 하지 않습니다.
- 실제 PNG 생성이 불가능한 상황이라면 임의로 다른 것으로 대체하지 말고, 불가능한 이유를 `design/character/drafts/README.md`에 기록한 뒤 종료합니다.

## 2단계 작업 (시안이 확정된 뒤에 별도로 요청할 예정)

확정된 시안을 기준으로 아래 22개 상태를 동일한 인물과 화풍으로 제작합니다.

idle, greeting, listening, speaking_1, speaking_2, speaking_3, thinking, smiling,
pointing_up, pointing_down, pointing_left, pointing_right,
pointing_up_left, pointing_up_right, pointing_down_left, pointing_down_right,
walking_1, walking_2, pressing, confirming, success, goodbye

- 모든 상태는 캔버스 크기와 발 위치(anchor: 하단 중앙)를 통일합니다.
- pointing 계열은 화면 좌표계를 기준으로 하며, 손가락 끝의 좌표를 JSON 파일로 함께 기록합니다.
