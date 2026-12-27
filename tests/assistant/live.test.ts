import { describe, expect, it } from 'vitest';
import { DelegationCoordinator, type LiveClientEvent } from '../../src/assistant/live/delegation';
import { buildSessionConfig, createLiveSession, sanitizeTools } from '../../server/live/session';

const wrap = (inner: unknown, delegationId = 'd1') => ({ type: 'response.event', delegation_id: delegationId, event: inner });
const call = (callId: string, name: string, args: unknown) => wrap({ type: 'response.output_item.done', item: { type: 'function_call', call_id: callId, name, arguments: JSON.stringify(args) } });
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(onToolCall: (name: string, args: any, signal: AbortSignal) => Promise<unknown>) {
  const sent: LiveClientEvent[] = [];
  const coordinator = new DelegationCoordinator({ send: (e) => sent.push(e), onToolCall, newId: () => `id${sent.length}` });
  const outputs = () => sent.filter((e) => e.type === 'response.item.create').map((e: any) => ({ callId: e.item.call_id, output: JSON.parse(e.item.output) }));
  const continues = () => sent.filter((e) => e.type === 'response.create').length;
  return { coordinator, sent, outputs, continues };
}

describe('GPT-Live delegation 조정자', () => {
  it('도구 결과를 돌려보낸 뒤에 response.create를 한 번만 보낸다', async () => {
    const t = setup(async (name, args) => ({ success: true, action: name, echoed: args.itemId }));
    t.coordinator.handle(wrap({ type: 'response.created', response: { id: 'r1' } }));
    t.coordinator.handle(call('c1', 'select_item', { itemId: 'bulgogi-burger' }));
    await tick();
    expect(t.outputs()).toEqual([{ callId: 'c1', output: { success: true, action: 'select_item', echoed: 'bulgogi-burger' } }]);
    expect(t.continues()).toBe(0); // response가 끝나기 전에는 이어서 실행시키지 않는다
    t.coordinator.handle(wrap({ type: 'response.completed', response: { id: 'r1', output: [] } }));
    expect(t.continues()).toBe(1);
    t.coordinator.handle(wrap({ type: 'response.completed', response: { id: 'r1', output: [] } }));
    expect(t.continues()).toBe(1);
  });

  it('도구 호출이 없는 response에는 response.create를 보내지 않는다', () => {
    const t = setup(async () => ({ success: true }));
    t.coordinator.handle(wrap({ type: 'response.created', response: { id: 'r1' } }));
    t.coordinator.handle(wrap({ type: 'response.completed', response: { id: 'r1' } }));
    expect(t.sent).toHaveLength(0);
  });

  it('고객이 요청을 바꾸면 실행 중인 호출을 중단하고, 대기 중인 호출은 실행하지 않은 채 cancelled를 돌려보낸다', async () => {
    const executed: string[] = [];
    const t = setup(
      (name, args, signal) =>
        new Promise((resolve, reject) => {
          executed.push(args.itemId);
          signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
          setTimeout(() => resolve({ success: true, action: name }), 50);
        }),
    );
    t.coordinator.handle(wrap({ type: 'response.created', response: { id: 'r1' } }));
    t.coordinator.handle(call('c1', 'add_to_cart', { itemId: 'bulgogi-burger' }));
    t.coordinator.handle(call('c2', 'add_to_cart', { itemId: 'cola' }));
    await tick();
    t.coordinator.invalidate(); // "아니 치킨버거로 바꿔 주세요"
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(executed).toEqual(['bulgogi-burger']); // 두 번째 호출은 실행되지 않았다
    const outputs = t.outputs();
    expect(outputs.map((o) => o.callId)).toEqual(['c1', 'c2']); // 무효화한 호출에도 결과를 돌려보낸다
    expect(outputs.every((o) => o.output.cancelled === true && o.output.success === false)).toBe(true);
    t.coordinator.handle(wrap({ type: 'response.completed', response: { id: 'r1' } }));
    expect(t.continues()).toBe(1);

    // 무효화 이후에 도착한 새 요청은 정상적으로 실행된다
    t.coordinator.handle(wrap({ type: 'response.created', response: { id: 'r2' } }));
    t.coordinator.handle(call('c3', 'add_to_cart', { itemId: 'chicken-burger' }));
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(executed).toEqual(['bulgogi-burger', 'chicken-burger']);
    expect(t.outputs()[2].output.success).toBe(true);
  });

  it('세션이 끝난 뒤에 끝난 도구의 결과는 보내지 않는다', async () => {
    const t = setup(() => new Promise((resolve) => setTimeout(() => resolve({ success: true }), 20)));
    t.coordinator.handle(call('c1', 'open_cart', {}));
    await tick();
    t.coordinator.dispose();
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(t.sent).toHaveLength(0);
  });

  it('백엔드 token 사용량은 response마다 한 번만 집계한다', () => {
    const usage: number[] = [];
    const coordinator = new DelegationCoordinator({ send: () => undefined, onToolCall: async () => ({}), onBackendUsage: (u) => usage.push(u.inputTokens + u.outputTokens) });
    const done = wrap({ type: 'response.completed', response: { id: 'r1', usage: { input_tokens: 100, output_tokens: 20 } } });
    coordinator.handle(done);
    coordinator.handle(done);
    expect(usage).toEqual([120]);
  });
});

describe('GPT-Live 세션 생성 (서버)', () => {
  const base = {
    apiKey: 'test-key',
    liveModel: 'gpt-live-1.2',
    delegationModel: 'gpt-6.1-terra',
    voice: 'sandeul',
    storeName: '테스트 매장',
    menu: [],
    allowedTools: new Set(['get_screen', 'add_to_cart']),
  };

  it('등록된 도구만 통과시킨다', () => {
    const tools = sanitizeTools([{ name: 'get_screen', description: 'a', parameters: { type: 'object' } }, { name: 'run_javascript' }, null], base.allowedTools);
    expect(tools.map((t) => t.name)).toEqual(['get_screen']);
    expect(tools[0].strict).toBe(true);
  });

  it('세션 설정에 음성, 위임 모델, 도구를 넣는다', () => {
    const session: any = buildSessionConfig({ ...base, body: { sdp: 'x', tools: [{ name: 'add_to_cart' }], context: '현재 화면: 메뉴 선택' } }, 'gpt-6.1-terra');
    expect(session.model).toBe('gpt-live-1.2');
    expect(session.audio.output.voice).toBe('sandeul');
    expect(session.delegation.type).toBe('responses');
    expect(session.delegation.responses.model).toBe('gpt-6.1-terra');
    expect(session.delegation.responses.tools).toHaveLength(1);
    expect(session.input[0].role).toBe('developer');
    expect(session.instructions).toContain('Interruption policy:');
  });

  it('SDP가 없으면 400을 반환하고 외부 API를 호출하지 않는다', async () => {
    let called = 0;
    const result = await createLiveSession({ ...base, body: {}, fetchImpl: (async () => (called++, new Response('{}'))) as typeof fetch });
    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(called).toBe(0);
  });

  it('위임 모델이 거부되면 권장 모델로 한 번 더 시도하고, API key를 응답에 포함하지 않는다', async () => {
    const models: string[] = [];
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      models.push(body.session.delegation.responses.model);
      if (models.length === 1) return new Response(JSON.stringify({ error: { message: 'invalid model' } }), { status: 400 });
      return new Response(JSON.stringify({ session: { id: 'live_1' }, transport: { type: 'webrtc', sdp: 'answer' } }), { status: 201 });
    }) as unknown as typeof fetch;
    const result = await createLiveSession({ ...base, body: { sdp: 'offer' }, fetchImpl });
    expect(models).toEqual(['gpt-6.1-terra', 'gpt-6-luna']);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.body.session.delegationModel).toBe('gpt-6-luna');
      expect(result.body.transport.sdp).toBe('answer');
    }
    expect(JSON.stringify(result)).not.toContain('test-key');
  });
});
