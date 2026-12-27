import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { MenuItem } from '../../shared/types';

// 캐셔로서의 말투, 예상 질문과 대답 방법은 knowledge.md에 있고, 가격과 구성 같은 값은 실제 메뉴 데이터에서 만든다.
// 안내원이 "확인해 보겠습니다"라고 미루지 않고 바로 대답할 수 있도록 모든 AI 지침에 포함한다.
let guide: string | null = null;
function loadGuide(): string {
  if (guide === null) {
    guide = '';
    // 배포용 bundle에서는 이 파일의 위치가 달라지므로, 프로젝트 루트를 기준으로 한 경로도 시도한다.
    for (const file of [fileURLToPath(new URL('./knowledge.md', import.meta.url)), `${process.cwd()}/server/ai/knowledge.md`]) {
      try {
        guide = readFileSync(file, 'utf8');
        break;
      } catch {
        /* 다음 경로를 시도한다 */
      }
    }
  }
  return guide;
}

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const SPICY = ['안 매움', '조금 매움', '매움', '아주 매움'];

export function buildKnowledge(menu: MenuItem[]): string {
  const available = (m: MenuItem) => (m.soldOut ? ' (품절)' : '');
  const sides = menu.filter((m) => m.category === 'side');
  const drinks = menu.filter((m) => m.category === 'drink');
  const setItems = menu.filter((m) => m.setAvailable);
  const defaultSide = sides.find((m) => m.isDefaultSetSide);
  const defaultDrink = drinks.find((m) => m.isDefaultSetDrink);
  const swap = (list: MenuItem[]) =>
    list.map((m) => `${m.name}${m.setUpcharge ? ` +${won(m.setUpcharge)}` : ' 추가 금액 없음'}${available(m)}`).join(', ');
  const options = new Map<string, number>();
  for (const m of setItems) for (const o of m.options) options.set(o.name, o.priceDelta);

  const lines = [
    '# 현재 메뉴 정보 (실제 데이터)',
    `- 세트 구성: 버거 + 사이드 1개 + 음료 1개. 기본 사이드는 ${defaultSide?.name ?? '없음'}, 기본 음료는 ${defaultDrink?.name ?? '없음'}입니다.`,
    `- 세트로 주문할 수 있는 메뉴와 가격: ${setItems.map((m) => `${m.name} 단품 ${won(m.price)} / 세트 ${won(m.price + m.setPriceDelta)}${available(m)}`).join('; ')}`,
    `- 세트의 사이드로 고를 수 있는 것: ${swap(sides)}`,
    `- 세트의 음료로 고를 수 있는 것: ${swap(drinks)}`,
    `- 버거 옵션: ${[...options].map(([name, delta]) => `${name}${delta ? ` +${won(delta)}` : ''}`).join(', ') || '없음'}`,
    `- 추천 표시가 있는 메뉴: ${menu.filter((m) => m.recommended && !m.soldOut).map((m) => m.name).join(', ') || '없음'}`,
    `- 지금 품절인 메뉴: ${menu.filter((m) => m.soldOut).map((m) => m.name).join(', ') || '없음'}`,
    '- 전체 메뉴:',
    ...menu.map(
      (m) =>
        `  - ${m.name}${available(m)}: ${won(m.price)}, ${SPICY[m.spicyLevel]}, 부드러운 정도 ${m.softness}/3, ${m.description}` +
        `${m.ingredients.length ? `, 재료: ${m.ingredients.join('·')}` : ''}` +
        `${m.allergens.length ? `, 알레르기: ${m.allergens.join('·')}` : ', 등록된 알레르기 정보 없음'}`,
    ),
  ];
  return `${loadGuide()}\n\n${lines.join('\n')}`;
}
