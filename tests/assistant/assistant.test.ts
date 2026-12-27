import { describe, expect, it } from 'vitest';
import { AssistanceManager, DEFAULT_ASSISTANCE } from '../../src/assistant/assistanceManager';
import { ContextManager } from '../../src/assistant/contextManager';
import { DemoAgent } from '../../src/assistant/demoAgent';
import { parseOrderLines, parseUtterance } from '../../src/assistant/demoInterpreter';
import { recommendItems } from '../../src/assistant/menuSearch';
import { addLine } from '../../src/assistant/orderDriver';
import { PlanAgent, type PlanResponse } from '../../src/assistant/planAgent';
import { ToolRuntime } from '../../src/assistant/tools';
import { isForbiddenAction } from '../../src/assistant/domPort';
import { FakeKiosk, MENU } from './fakeKiosk';

function setup(delay = 0) {
  const kiosk = new FakeKiosk(MENU, delay);
  const ctx = new ContextManager();
  const tools = new ToolRuntime(kiosk, ctx);
  const said: string[] = [];
  const agent = new DemoAgent(kiosk, tools, ctx, { say: (t) => said.push(t) });
  return { kiosk, ctx, tools, agent, said };
}
const live = () => new AbortController().signal;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const COMPLEX = '불고기버거 세트 두 개랑 치킨버거 단품 하나 주세요. 세트 하나는 콜라, 하나는 사이다로 하고 감자튀김은 둘 다 기본으로 주세요.';

describe('복합 주문', () => {
  it('한 문장을 구성별 주문 항목으로 분해한다', () => {
    expect(parseOrderLines(COMPLEX, MENU)).toEqual([
      { itemId: 'bulgogi-burger', isSet: true, quantity: 1, drinkId: 'cola', optionIds: [] },
      { itemId: 'bulgogi-burger', isSet: true, quantity: 1, drinkId: 'cider', optionIds: [] },
      { itemId: 'chicken-burger', isSet: false, quantity: 1, optionIds: [] },
    ]);
  });

  it('추가 질문 없이 실제 버튼을 눌러서 옵션이 다른 항목을 따로 담는다', async () => {
    const { kiosk, agent, said } = setup();
    await agent.handle(COMPLEX);
    expect(kiosk.cart.map((l) => [l.itemId, l.isSet, l.sideId, l.drinkId, l.quantity])).toEqual([
      ['bulgogi-burger', true, 'fries', 'cola', 1],
      ['bulgogi-burger', true, 'fries', 'cider', 1],
      ['chicken-burger', false, undefined, undefined, 1],
    ]);
    expect(kiosk.pressed).toContain('choice-set');
    expect(said.some((s) => s.includes('?') && !s.includes('더 필요하신'))).toBe(false);
  });

  it('필수 정보가 빠졌을 때에만 질문하고, 답변을 받으면 이어서 진행한다', async () => {
    const { kiosk, agent, said } = setup();
    await agent.handle('불고기버거 세트 하나 주세요');
    expect(kiosk.screen).toBe('drink');
    expect(said[said.length - 1]).toContain('음료');
    await agent.handle('사이다요');
    expect(kiosk.cart).toHaveLength(1);
    expect(kiosk.cart[0]).toMatchObject({ itemId: 'bulgogi-burger', isSet: true, drinkId: 'cider', quantity: 1 });
  });
});

describe('중복 주문 방지와 유효성 검증', () => {
  it('같은 requestId의 요청은 한 번만 반영한다', async () => {
    const { kiosk, tools } = setup();
    const args = { itemId: 'bulgogi-burger', isSet: true, sideId: null, drinkId: 'cola', optionIds: [], quantity: 1, requestId: 'r1' };
    const first = await tools.run('add_to_cart', args, live());
    const second = await tools.run('add_to_cart', args, live());
    expect(first.success).toBe(true);
    expect(second.duplicate).toBe(true);
    expect(kiosk.cart).toHaveLength(1);
    expect(kiosk.cart[0].quantity).toBe(1);
  });

  it('품절 상품과 존재하지 않는 상품을 거부한다', async () => {
    const { kiosk, tools, agent, said } = setup();
    const soldOut = await tools.run('add_to_cart', { itemId: 'shrimp-burger', isSet: false, sideId: null, drinkId: null, optionIds: [], quantity: 1, requestId: 'a' }, live());
    const missing = await tools.run('add_to_cart', { itemId: 'pizza', isSet: false, sideId: null, drinkId: null, optionIds: [], quantity: 1, requestId: 'b' }, live());
    const unknownTool = await tools.run('run_javascript', { code: 'alert(1)' }, live());
    expect(soldOut.success).toBe(false);
    expect(String(soldOut.error)).toContain('품절');
    expect(missing.success).toBe(false);
    expect(unknownTool.success).toBe(false);
    await agent.handle('새우버거 하나 주세요');
    expect(said.join(' ')).toContain('품절');
    expect(kiosk.cart).toHaveLength(0);
  });

  it('포장 또는 매장 식사를 선택하기 전에는 주문을 확정할 수 없고, 선택한 값이 반영된다', async () => {
    const { kiosk, tools } = setup();
    await tools.run('add_to_cart', { itemId: 'nuggets', isSet: null, sideId: null, drinkId: null, optionIds: [], quantity: 1, requestId: 'n' }, live());
    await tools.run('request_confirmation', {}, live());
    expect(kiosk.diningMode).toBe('takeOut'); // 주문은 일단 포장으로 시작한다
    const early = await tools.run('navigate', { target: 'confirm_yes' }, live());
    expect(early.success).toBe(false);
    expect(kiosk.screen).toBe('confirm');
    const dine = await tools.run('navigate', { target: 'eat_in' }, live());
    expect(dine.success).toBe(true);
    expect(kiosk.diningMode).toBe('eatIn');
    expect((await tools.run('navigate', { target: 'confirm_yes' }, live())).success).toBe(true);
    expect(kiosk.screen).toBe('payMethod');
  });

  it('AI가 결제 수단은 선택할 수 있지만, 결제 승인 버튼은 누를 수 없다', async () => {
    const { kiosk, tools } = setup();
    await tools.run('add_to_cart', { itemId: 'nuggets', isSet: null, sideId: null, drinkId: null, optionIds: [], quantity: 1, requestId: 'n' }, live());
    // 주문 확인 전에는 결제 수단을 선택할 수 없다
    expect((await tools.run('navigate', { target: 'pay:card' }, live())).success).toBe(false);
    await tools.run('request_confirmation', {}, live());
    await tools.run('navigate', { target: 'take_out' }, live());
    await tools.run('navigate', { target: 'confirm_yes' }, live());
    expect(kiosk.screen).toBe('payMethod');
    // 등록되지 않은 결제 수단과 버튼 ID를 직접 지정하는 요청은 거부한다
    expect((await tools.run('navigate', { target: 'pay:coupon' }, live())).success).toBe(false);
    expect((await tools.run('navigate', { target: 'pay-test-complete' }, live())).success).toBe(false);
    expect((await tools.run('navigate', { target: 'pay:check' }, live())).success).toBe(false); // 체크카드는 카드로 합쳐졌다
    // 화면에 있는 버튼은 press_button으로 누를 수 있고, 화면에 없는 버튼은 거부한다
    expect((await tools.run('press_button', { actionId: 'item-nuggets' }, live())).success).toBe(false);
    expect((await tools.run('press_button', { actionId: 'nav-back' }, live())).success).toBe(true);
    expect(kiosk.screen).toBe('confirm');
    expect((await tools.run('press_button', { actionId: 'confirm-yes' }, live())).success).toBe(true);
    const pay = await tools.run('navigate', { target: 'pay:card' }, live());
    expect(pay.success).toBe(true);
    expect(kiosk.payMethod).toBe('card');
    expect(kiosk.screen).toBe('payment');
    // 결제 화면에서는 어떤 도구로도 결제를 승인할 수 없다
    for (const target of ['pay:card', 'pay-test-complete', 'virtual-approve', 'confirm_yes']) {
      expect((await tools.run('navigate', { target }, live())).success).toBe(false);
    }
    for (const actionId of ['pay-test-complete', 'virtual-fail', 'virtual-cancel']) {
      expect((await tools.run('press_button', { actionId }, live())).success).toBe(false);
    }
    expect(kiosk.paid).toBe(false);
    expect(isForbiddenAction('pay-test-complete')).toBe(true);
    expect(isForbiddenAction('virtual-approve')).toBe(true);
    expect(isForbiddenAction('pay-card')).toBe(false);
    expect(isForbiddenAction('pay-cash')).toBe(false);
  });

  it('현금을 선택하면 결제 없이 주문번호 화면으로 이동한다', async () => {
    const { kiosk, tools } = setup();
    await tools.run('add_to_cart', { itemId: 'nuggets', isSet: null, sideId: null, drinkId: null, optionIds: [], quantity: 1, requestId: 'n' }, live());
    await tools.run('request_confirmation', {}, live());
    await tools.run('navigate', { target: 'take_out' }, live());
    await tools.run('navigate', { target: 'confirm_yes' }, live());
    expect((await tools.run('navigate', { target: 'pay:cash' }, live())).success).toBe(true);
    expect(kiosk.payMethod).toBe('cash');
    expect(kiosk.screen).toBe('done');
    expect(kiosk.paid).toBe(false);
  });
});

describe('추천과 참조', () => {
  it('예산과 맵기 조건을 실제 메뉴 데이터로 판단한다', async () => {
    const recs = recommendItems(MENU, { maxPrice: 10000, notSpicy: true, filling: true });
    expect(recs.length).toBeGreaterThan(0);
    for (const r of recs) {
      const m = MENU.find((x) => x.id === r.itemId)!;
      expect(r.price).toBe(r.asSet ? m.price + m.setPriceDelta : m.price);
      expect(r.price).toBeLessThanOrEqual(10000);
      expect(m.spicyLevel).toBe(0);
      expect(m.soldOut).toBe(false);
    }
    const { agent, said } = setup();
    await agent.handle('만원 안으로 안 매운 거 추천해 줘');
    expect(said[0]).toMatch(/원\)/);
    expect(said[0]).not.toContain('매콤버거');
  });

  it('이전에 본 상품을 순서로 참조한다', async () => {
    const { kiosk, agent, ctx } = setup();
    ctx.noteViewed('egg-burger');
    ctx.noteViewed('nuggets');
    await agent.handle('아까 두 번째로 봤던 거 주세요');
    expect(kiosk.cart.map((l) => l.itemId)).toEqual(['nuggets']);
  });

  it('등록된 재료 데이터로 질문에 답한다', async () => {
    const { agent, said } = setup();
    await agent.handle('그 소고기 들어간 거 뭐였지?');
    expect(said[0]).toContain('불고기버거');
  });
});

describe('끼어들기와 작업 취소', () => {
  it('취소된 작업은 그 이후에 주문 상태를 변경하지 않는다', async () => {
    const kiosk = new FakeKiosk(MENU, 5);
    const ctl = new AbortController();
    const run = addLine(kiosk, { itemId: 'bulgogi-burger', isSet: true, drinkId: 'cola', quantity: 2 }, ctl.signal).catch((e) => e);
    await wait(12);
    ctl.abort();
    const revision = kiosk.revision;
    const result = await run;
    await wait(40);
    expect((result as Error).name).toBe('AbortError');
    expect(kiosk.revision).toBe(revision);
    expect(kiosk.cart).toHaveLength(0);
  });

  it('조작 도중에 다른 메뉴로 정정하면 이전 작업을 중단하고 변경한다', async () => {
    const { kiosk, agent } = setup(5);
    const first = agent.handle('불고기버거 세트 하나에 콜라로 해줘');
    await wait(12);
    await agent.handle('아니 치킨버거로 바꿔 주세요');
    await first;
    expect(kiosk.cart.map((l) => [l.itemId, l.isSet, l.drinkId, l.quantity])).toEqual([['chicken-burger', true, 'cola', 1]]);
  });

  it('수량을 정정하면 최종 수량이 정확히 맞는다', async () => {
    const { kiosk, agent } = setup();
    await agent.handle('불고기버거 세트 두 개 콜라로 주세요');
    expect(kiosk.cart[0].quantity).toBe(2);
    await agent.handle('아니 하나만 주세요');
    expect(kiosk.cart).toHaveLength(1);
    expect(kiosk.cart[0].quantity).toBe(1);
  });

  it('사용자가 직접 터치한 선택을 유지한 채로 음성 요청을 이어서 처리한다', async () => {
    const { kiosk, agent } = setup();
    kiosk.touch('item-bulgogi-burger');
    kiosk.touch('choice-set');
    kiosk.touch('side-cheese-sticks');
    kiosk.touch('drink-cola');
    await agent.handle('콜라 말고 사이다로 바꿔 줘');
    expect(kiosk.cart).toHaveLength(1);
    expect(kiosk.cart[0]).toMatchObject({ itemId: 'bulgogi-burger', isSet: true, sideId: 'cheese-sticks', drinkId: 'cider' });
  });

  it('결제 직전에 주문을 변경할 수 있다', async () => {
    const { kiosk, agent } = setup();
    await agent.handle('치킨너겟 하나 주세요');
    await agent.handle('주문할게요');
    expect(kiosk.screen).toBe('confirm');
    expect(parseUtterance('아니요 수정할게요', MENU, { screen: 'confirm', hasDraft: false })[0].type).toBe('confirm_edit');
    await agent.handle('불고기버거 단품 하나 추가해 주세요');
    expect(kiosk.cart.map((l) => l.itemId)).toEqual(['nuggets', 'bulgogi-burger']);
  });
});

describe('AI 모델의 JSON 버튼 계획 경로', () => {
  it('계획의 버튼을 순서대로 누르고, 결제 승인 버튼은 건너뛴다', async () => {
    const kiosk = new FakeKiosk();
    const plans: PlanResponse[] = [
      { say: '네, 치킨너겟 담아 드릴게요.', actions: [{ press: 'category-chicken' }, { press: 'item-nuggets' }, { press: 'pay-test-complete' }, { press: 'virtual-approve' }], continue: true, model: 'test-model' },
      { say: '담았어요.', actions: [], continue: false, model: 'test-model' },
    ];
    const said: string[] = [];
    const agent = new PlanAgent(kiosk, { say: (t) => said.push(t) }, async () => plans.shift()!);
    await agent.handle('치킨너겟 하나 주세요');
    expect(kiosk.pressed).toEqual(['category-chicken', 'item-nuggets']);
    expect(kiosk.cart.map((l) => l.itemId)).toEqual(['nuggets']);
    expect(said).toEqual(['네, 치킨너겟 담아 드릴게요.', '담았어요.']);
  });

  it('계획 경로에서 포장 선택과 결제 수단 선택은 누르고, 결제 승인 버튼은 누르지 않는다', async () => {
    const kiosk = new FakeKiosk();
    kiosk.touch('category-chicken');
    kiosk.touch('item-nuggets');
    kiosk.touch('order-button');
    const plans: PlanResponse[] = [
      { say: '포장으로 할게요.', actions: [{ press: 'mode-takeOut' }, { press: 'confirm-yes' }], continue: true, model: 'test-model' },
      { say: '카드로 결제할게요.', actions: [{ press: 'pay-card' }], continue: true, model: 'test-model' },
      { say: '카드를 넣어 주세요.', actions: [{ press: 'pay-test-complete' }], continue: false, model: 'test-model' },
    ];
    const agent = new PlanAgent(kiosk, { say: () => {} }, async () => plans.shift()!);
    await agent.handle('포장이고 카드로 결제할게요. 주문 맞아요.');
    expect(kiosk.pressed).toEqual(['mode-takeOut', 'confirm-yes', 'pay-card']);
    expect(kiosk.screen).toBe('payment');
    expect(kiosk.paid).toBe(false);
  });

  it('응답을 기다리는 동안 화면이 바뀌면 오래된 계획을 폐기한다', async () => {
    const kiosk = new FakeKiosk();
    let calls = 0;
    const agent = new PlanAgent(kiosk, { say: () => {} }, async () => {
      if (++calls === 1) {
        kiosk.touch('category-chicken'); // 응답이 오기 전에 사용자가 직접 터치함
        return { say: '오래된 계획', actions: [{ press: 'item-bulgogi-burger' }], continue: false, model: 'm' };
      }
      return { say: '', actions: [{ press: 'item-nuggets' }], continue: false, model: 'm' };
    });
    await agent.handle('주문');
    expect(calls).toBe(2);
    expect(kiosk.pressed).toEqual(['item-nuggets']);
  });

  it('새 요청이 들어오면 진행 중인 요청을 중단한다', async () => {
    const kiosk = new FakeKiosk(MENU, 5);
    const agent = new PlanAgent(kiosk, { say: () => {} }, async (req) =>
      req.utterance === 'A'
        ? { say: '', actions: [{ press: 'item-bulgogi-burger' }, { press: 'choice-set' }, { press: 'side-fries' }, { press: 'drink-cola' }, { press: 'options-done' }], continue: false, model: 'm' }
        : { say: '', actions: [], continue: false, model: 'm' });
    const first = agent.handle('A');
    await wait(8);
    await agent.handle('B');
    await first;
    await wait(40);
    expect(kiosk.cart).toHaveLength(0);
    expect(kiosk.pressed.length).toBeLessThan(5);
  });
});

describe('능동적 도움 제안', () => {
  it('무입력 시간이 지나면 제안하고, 제안한 뒤에는 cooldown 동안 다시 제안하지 않는다', () => {
    const m = new AssistanceManager(() => DEFAULT_ASSISTANCE);
    m.reset(0);
    m.onScreen('set', 0);
    expect(m.check('set', 14_000)).toBeNull();
    expect(m.check('set', 15_000)).toBe('idle');
    m.quiet(15_000);
    expect(m.check('set', 40_000)).toBeNull();
    expect(m.check('set', 15_000 + 60_000 + 15_000)).toBe('idle');
  });

  it('두 화면의 왕복과 진행되지 않는 반복 입력을 감지한다', () => {
    const m = new AssistanceManager(() => DEFAULT_ASSISTANCE);
    m.reset(0);
    (['set', 'side', 'set', 'side', 'set'] as const).forEach((s, i) => m.onScreen(s, i * 1000));
    expect(m.check('set', 5000)).not.toBeNull();
    const r = new AssistanceManager(() => DEFAULT_ASSISTANCE);
    r.reset(0);
    r.onScreen('menu', 0);
    [1000, 2000, 3000].forEach((t) => r.onInput(false, t));
    expect(r.check('menu', 3500)).toBe('repeat_fail');
  });

  it('시작 화면에서도 15초 동안 입력이 없으면 제안하고, 결제 화면에서는 제안하지 않는다', () => {
    const m = new AssistanceManager(() => DEFAULT_ASSISTANCE);
    m.reset(0);
    m.onScreen('start', 0);
    expect(m.check('start', 14_000)).toBeNull();
    expect(m.check('start', 15_000)).toBe('idle');
    expect(m.idleSeconds(15_000)).toBe(15);
    m.onScreen('payment', 61_000);
    expect(m.check('payment', 200_000)).toBeNull();
  });
});
