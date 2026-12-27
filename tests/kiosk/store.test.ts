import { describe, expect, it } from 'vitest';
import { useKiosk } from '../../src/kiosk/store';
import { withAiSource } from '../../src/kiosk/inputSource';

const kiosk = () => useKiosk.getState();

describe('키오스크 store: 포장 선택 시점과 AI의 결제 수단 선택', () => {
  it('주문은 포장으로 시작하고, 결제 전에 포장 또는 매장 식사를 선택해야 하며, AI는 결제 수단까지만 선택할 수 있다', async () => {
    expect(kiosk().start('takeOut').success).toBe(true);
    expect(kiosk().diningMode).toBe('takeOut');
    expect(kiosk().diningChosen).toBe(false);

    const item = kiosk().menu.find((m) => !m.soldOut && !m.setAvailable && m.options.length === 0)!;
    kiosk().selectCategory(item.category);
    expect(kiosk().selectItem(item.id).success).toBe(true);
    expect(kiosk().cart).toHaveLength(1);
    expect(kiosk().requestConfirmation().success).toBe(true);

    // 포장 또는 매장 식사를 선택하기 전에는 결제 단계로 넘어갈 수 없다
    expect(kiosk().confirmOrder().success).toBe(false);
    expect(kiosk().screen).toBe('confirm');
    expect(withAiSource(() => kiosk().setDiningMode('eatIn')).success).toBe(true);
    expect(kiosk().diningMode).toBe('eatIn');
    expect(kiosk().getSnapshot().diningChosen).toBe(true);
    expect(kiosk().confirmOrder().success).toBe(true);
    expect(kiosk().screen).toBe('payMethod');

    // AI가 결제 수단을 선택할 수 있다
    expect(withAiSource(() => kiosk().choosePayMethod('card')).success).toBe(true);
    expect(kiosk().screen).toBe('payment');
    expect(kiosk().payMethod).toBe('card');

    // AI는 결제를 승인할 수 없다
    await withAiSource(() => kiosk().reportPayment('approved'));
    expect(kiosk().paymentStatus).toBe('waiting');
    expect(kiosk().screen).toBe('payment');
    expect(kiosk().orderNumber).toBeNull();
  });
});
