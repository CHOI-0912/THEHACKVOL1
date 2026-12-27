// Context Manager: 화면, 장바구니, 선택 이력, 최근에 본 메뉴를 관리하고, 변경된 내용만 짧게 요약해서 AI에게 전달한다.
import type { KioskSnapshot } from '@shared/types';
import type { Recommendation } from './menuSearch';
import type { NeedInfo } from './orderDriver';
import type { KioskView, LineTarget } from './types';

const SCREEN_NAMES: Record<string, string> = {
  start: '주문 시작', menu: '메뉴 선택', set: '단품/세트 선택', side: '사이드 선택', drink: '음료 선택',
  options: '추가 옵션 선택', cart: '장바구니', confirm: '최종 주문 확인', payMethod: '결제 수단 선택', payment: '결제', done: '주문 완료',
};

export const screenName = (s: string) => SCREEN_NAMES[s] ?? s;

export class ContextManager {
  viewed: string[] = []; // 사용자가 살펴본 메뉴 ID (본 순서대로)
  lastRecommended: Recommendation[] = [];
  lastLineId?: string;
  lastTarget?: LineTarget;
  pending?: { target: LineTarget; need: NeedInfo; rest: LineTarget[] };
  private lastSent?: KioskSnapshot;
  private lastDraftItem?: string;

  noteViewed(itemId: string) {
    if (this.viewed[this.viewed.length - 1] !== itemId) this.viewed.push(itemId);
    if (this.viewed.length > 20) this.viewed.shift();
  }

  observe(view: KioskView) {
    const id = view.draft?.itemId;
    if (id && id !== this.lastDraftItem) this.noteViewed(id);
    this.lastDraftItem = id;
    if (this.lastLineId && !view.cart.some((l) => l.lineId === this.lastLineId)) this.lastLineId = undefined;
  }

  // 직전에 전달한 상태와 비교해서 변경된 내용만 자연어로 요약한다. 변경이 없으면 null을 반환한다.
  delta(snap: KioskSnapshot, cause: 'user' | 'ai' | 'system' = 'system'): string | null {
    const prev = this.lastSent;
    this.lastSent = snap;
    const parts: string[] = [];
    if (!prev || prev.screen !== snap.screen) {
      parts.push(`현재 화면: ${screenName(snap.screen)}${prev ? ` (이전 화면: ${screenName(prev.screen)})` : ''}`);
      if (snap.visibleItems.length) parts.push(`화면에 보이는 항목: ${snap.visibleItems.slice(0, 8).map((i) => i.name).join(', ')}`);
    } else if (prev.category !== snap.category) {
      parts.push(`카테고리 변경: ${snap.category}. 보이는 항목: ${snap.visibleItems.slice(0, 8).map((i) => i.name).join(', ')}`);
    }
    const sel = (s: KioskSnapshot) => (s.selectedItem ? JSON.stringify([s.selectedItem.itemId, s.selectedItem.isSet, s.selectedItem.sideId, s.selectedItem.drinkId, s.selectedItem.optionIds, s.selectedItem.quantity]) : '');
    if (!prev || sel(prev) !== sel(snap)) {
      const s = snap.selectedItem;
      parts.push(s ? `선택 중인 메뉴: ${s.name}${s.isSet == null ? '' : s.isSet ? ' 세트' : ' 단품'}${s.sideId ? `, 사이드 ${s.sideId}` : ''}${s.drinkId ? `, 음료 ${s.drinkId}` : ''}, 수량 ${s.quantity}` : prev?.selectedItem ? '선택 중인 메뉴 없음' : '');
    }
    const cartKey = (s: KioskSnapshot) => JSON.stringify(s.cart.map((l) => [l.lineId, l.quantity, l.drinkId, l.sideId, l.optionIds]));
    if (!prev || cartKey(prev) !== cartKey(snap)) {
      parts.push(
        snap.cart.length
          ? `장바구니: ${snap.cart.map((l) => `${l.name}${l.isSet ? ' 세트' : ''} ${l.quantity}개(lineId ${l.lineId})`).join(', ')}. 합계 ${snap.totalPrice.toLocaleString('ko-KR')}원`
          : prev ? '장바구니가 비었음' : '',
      );
    }
    const text = parts.filter(Boolean).join('\n');
    if (!text) return null;
    const who = cause === 'user' ? '고객이 직접 화면을 터치함' : cause === 'ai' ? '안내원의 조작이 반영됨' : '상태 갱신';
    return `[키오스크 상태 변경: ${who}, revision ${snap.revision}]\n${text}`;
  }

  reset() {
    this.viewed = [];
    this.lastRecommended = [];
    this.lastLineId = undefined;
    this.lastTarget = undefined;
    this.pending = undefined;
    this.lastSent = undefined;
    this.lastDraftItem = undefined;
  }
}
