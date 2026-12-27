import type { MenuItem } from '@shared/types';

export const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();

export function findItem(menu: MenuItem[], id: string): MenuItem | undefined {
  return menu.find((m) => m.id === id);
}

// 이름, 재료, 설명, tag를 대상으로 검색한다. 등록된 메뉴 데이터만 근거로 사용한다.
export function searchMenu(menu: MenuItem[], query: string): MenuItem[] {
  const q = norm(query);
  if (!q) return [];
  const scored = menu
    .map((m) => {
      const name = norm(m.name);
      let score = 0;
      if (name === q) score = 100;
      else if (name.includes(q) || q.includes(name)) score = 70;
      else if (m.ingredients.some((i) => norm(i).includes(q) || q.includes(norm(i)))) score = 40;
      else if ((m.tags ?? []).some((t) => norm(t) === q)) score = 35;
      else if (norm(m.description).includes(q)) score = 20;
      return { m, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.map((x) => x.m);
}

export interface RecommendQuery {
  maxPrice?: number;
  notSpicy?: boolean;
  soft?: boolean;
  filling?: boolean;
  people?: number;
  ingredient?: string;
  category?: string;
  limit?: number;
}

export interface Recommendation {
  itemId: string;
  name: string;
  asSet: boolean;
  price: number; // 세트로 추천하는 경우에는 기본 구성의 세트 가격
  spicyLevel: number;
  softness: number;
  reason: string;
}

// 실제 가격과 메뉴 속성만 사용해서 추천한다. 품절 메뉴는 제외한다.
export function recommendItems(menu: MenuItem[], q: RecommendQuery): Recommendation[] {
  const people = Math.max(1, q.people ?? 1);
  const perPerson = q.maxPrice != null ? Math.floor(q.maxPrice / people) : undefined;
  const mains = menu.filter((m) => {
    if (m.soldOut) return false;
    if (q.category) return m.category === q.category;
    return m.category !== 'side' && m.category !== 'drink' && m.category !== 'dessert';
  });
  const out: (Recommendation & { score: number })[] = [];
  for (const m of mains) {
    if (q.notSpicy && m.spicyLevel > 0) continue;
    if (q.soft && m.softness < 3) continue;
    if (q.ingredient) {
      const k = norm(q.ingredient);
      const hit = m.ingredients.some((i) => norm(i).includes(k)) || (m.tags ?? []).some((t) => norm(t).includes(k)) || norm(m.name).includes(k);
      if (!hit) continue;
    }
    const setPrice = m.price + m.setPriceDelta;
    const canSet = m.setAvailable && (perPerson == null || setPrice <= perPerson);
    const wantSet = canSet && (q.filling || people > 1);
    const price = wantSet ? setPrice : m.price;
    if (perPerson != null && price > perPerson) continue;
    const reasons: string[] = [];
    if (q.notSpicy) reasons.push('맵지 않음');
    if (q.soft) reasons.push('부드러움');
    if (perPerson != null) reasons.push(`${price.toLocaleString('ko-KR')}원`);
    if (wantSet) reasons.push('세트 구성');
    let score = (m.recommended ? 5 : 0) + (wantSet ? 4 : 0) + m.softness * (q.soft ? 2 : 0);
    if (q.filling) score += price / 1000;
    if ((m.tags ?? []).includes('filling') && q.filling) score += 3;
    out.push({ itemId: m.id, name: m.name, asSet: wantSet, price, spicyLevel: m.spicyLevel, softness: m.softness, reason: reasons.join(', '), score });
  }
  out.sort((a, b) => b.score - a.score || a.price - b.price);
  return out.slice(0, q.limit ?? 3).map(({ score: _s, ...r }) => r);
}

export function defaultSide(menu: MenuItem[]): MenuItem | undefined {
  return menu.find((m) => m.isDefaultSetSide && !m.soldOut) ?? menu.find((m) => m.category === 'side' && !m.soldOut);
}

export function defaultDrink(menu: MenuItem[]): MenuItem | undefined {
  return menu.find((m) => m.isDefaultSetDrink && !m.soldOut) ?? menu.find((m) => m.category === 'drink' && !m.soldOut);
}
