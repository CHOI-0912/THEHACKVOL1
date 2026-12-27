// GPT-Live의 Responses delegation에서 오는 function call을 처리하는 조정자.
// WebRTC와 분리되어 있어서 단위 test가 가능하다.
//
// 공식 문서 기준의 규칙:
// - function call은 `response.event` 안의 `response.output_item.done`(item.type === 'function_call')에서만 수집한다.
// - 대기 중인 모든 호출에 `response.item.create`(function_call_output)를 보낸 뒤 `response.create`를 1회 보낸다.
// - 진행 중인 백엔드 작업을 취소하는 event는 없다. 고객이 요청을 바꾸면 앱이 세대(generation) 번호로 오래된 호출을 무효화하되,
//   무효화한 호출의 call_id에도 반드시 cancelled 결과를 돌려보낸다.

export interface LiveClientEvent {
  type: string;
  event_id: string;
  [key: string]: unknown;
}

export type ToolCallHandler = (name: string, args: unknown, signal: AbortSignal) => Promise<unknown>;

export interface DelegationHooks {
  send(event: LiveClientEvent): void;
  onToolCall: ToolCallHandler;
  onToolStart?(call: { name: string; args: unknown; callId: string }): void;
  onToolEnd?(call: { name: string; args: unknown; callId: string; output: unknown; ms: number; cancelled: boolean }): void;
  onBackendUsage?(usage: { inputTokens: number; outputTokens: number }): void;
  newId?(): string;
}

interface DelegationState {
  calls: number; // 현재 response에서 수집한 function call의 수
  answered: number; // 결과를 돌려보낸 수
  completed: boolean; // 현재 response가 끝났는지
  continued: boolean; // response.create를 이미 보냈는지
}

interface QueuedCall {
  delegationId: string;
  callId: string;
  name: string;
  rawArgs: string;
  generation: number;
}

export class DelegationCoordinator {
  private states = new Map<string, DelegationState>();
  private queue: QueuedCall[] = [];
  private running = false;
  private generation = 0;
  private current?: AbortController;
  private usageSeen = new Set<string>();
  private disposed = false;

  constructor(private hooks: DelegationHooks) {}

  get busy(): boolean {
    return this.running || this.queue.length > 0;
  }

  get pendingNames(): string[] {
    return this.queue.map((c) => c.name);
  }

  // 고객이 요청을 바꾸거나 화면을 직접 터치했을 때 호출한다.
  // 실행 중인 도구를 중단하고, 아직 실행하지 않은 호출은 실행하지 않은 채 cancelled 결과를 돌려보내게 한다.
  invalidate(): void {
    this.generation += 1;
    this.current?.abort();
  }

  // 세션이 끝나거나 다시 연결될 때 호출한다. 이전 세션의 늦은 결과가 새 주문 상태를 덮어쓰지 않도록 모두 버린다.
  dispose(): void {
    this.disposed = true;
    this.generation += 1;
    this.current?.abort();
    this.queue = [];
    this.states.clear();
  }

  // data channel에서 받은 최상위 event를 전달한다.
  handle(event: any): void {
    if (this.disposed || !event || event.type !== 'response.event' || !event.event) return;
    const delegationId = String(event.delegation_id ?? 'default');
    const inner = event.event;
    switch (inner.type) {
      case 'response.created':
        this.states.set(delegationId, { calls: 0, answered: 0, completed: false, continued: false });
        break;
      case 'response.output_item.done': {
        const item = inner.item;
        if (item?.type !== 'function_call' || typeof item.call_id !== 'string') break;
        const state = this.state(delegationId);
        state.calls += 1;
        this.queue.push({ delegationId, callId: item.call_id, name: String(item.name ?? ''), rawArgs: typeof item.arguments === 'string' ? item.arguments : '{}', generation: this.generation });
        void this.drain();
        break;
      }
      case 'response.completed':
      case 'response.incomplete':
      case 'response.failed': {
        const usage = inner.response?.usage;
        const responseId = String(inner.response?.id ?? '');
        if (usage && responseId && !this.usageSeen.has(responseId)) {
          this.usageSeen.add(responseId);
          this.hooks.onBackendUsage?.({ inputTokens: Number(usage.input_tokens) || 0, outputTokens: Number(usage.output_tokens) || 0 });
        }
        this.state(delegationId).completed = true;
        this.maybeContinue(delegationId);
        break;
      }
    }
  }

  private state(delegationId: string): DelegationState {
    let state = this.states.get(delegationId);
    if (!state) {
      state = { calls: 0, answered: 0, completed: false, continued: false };
      this.states.set(delegationId, state);
    }
    return state;
  }

  private id(): string {
    return this.hooks.newId?.() ?? (globalThis.crypto?.randomUUID?.() ?? `evt_${Date.now()}_${Math.random().toString(36).slice(2)}`);
  }

  private async drain(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      while (this.queue.length && !this.disposed) {
        const call = this.queue.shift()!;
        await this.execute(call);
      }
    } finally {
      this.running = false;
    }
  }

  private async execute(call: QueuedCall): Promise<void> {
    const started = Date.now();
    let args: unknown = {};
    let output: unknown;
    let cancelled = false;
    try {
      args = JSON.parse(call.rawArgs || '{}');
    } catch {
      output = { success: false, action: call.name, error: '도구 인자의 형식이 올바르지 않습니다.' };
    }
    if (output === undefined && call.generation !== this.generation) {
      // 고객이 요청을 바꾼 뒤에 도착했거나 대기하던 호출: 실행하지 않는다
      cancelled = true;
      output = cancelledOutput(call.name);
    }
    if (output === undefined) {
      const controller = new AbortController();
      this.current = controller;
      this.hooks.onToolStart?.({ name: call.name, args, callId: call.callId });
      try {
        output = await this.hooks.onToolCall(call.name, args, controller.signal);
        if (controller.signal.aborted && !isCancelled(output)) {
          // 중단된 뒤에 끝난 작업: 결과에 취소되었음을 표시해서 백엔드가 다시 확인하게 한다
          cancelled = true;
          output = { ...(typeof output === 'object' && output ? output : { result: output }), cancelled: true, note: '고객이 요청을 바꾸었습니다. get_screen으로 최신 상태를 확인하세요.' };
        } else if (isCancelled(output)) {
          cancelled = true;
        }
      } catch (e) {
        if (controller.signal.aborted || (e instanceof Error && e.name === 'AbortError')) {
          cancelled = true;
          output = cancelledOutput(call.name);
        } else {
          output = { success: false, action: call.name, error: e instanceof Error ? e.message : '도구 실행 중에 오류가 발생했습니다.' };
        }
      } finally {
        if (this.current === controller) this.current = undefined;
      }
    }
    if (this.disposed) return; // 이전 세션의 결과는 보내지 않는다
    this.hooks.send({ type: 'response.item.create', event_id: this.id(), item: { type: 'function_call_output', call_id: call.callId, output: JSON.stringify(output) } });
    this.hooks.onToolEnd?.({ name: call.name, args, callId: call.callId, output, ms: Date.now() - started, cancelled });
    const state = this.state(call.delegationId);
    state.answered += 1;
    this.maybeContinue(call.delegationId);
  }

  // 수집한 모든 호출에 결과를 돌려보냈고 현재 response가 끝났으면 백엔드를 이어서 실행시킨다.
  private maybeContinue(delegationId: string): void {
    const state = this.states.get(delegationId);
    if (!state || state.continued || !state.completed || state.calls === 0 || state.answered < state.calls) return;
    state.continued = true;
    this.hooks.send({ type: 'response.create', event_id: this.id() });
  }
}

function cancelledOutput(name: string) {
  return { success: false, action: name, cancelled: true, error: 'cancelled', note: '고객이 요청을 바꾸었거나 화면을 직접 터치해서 이 작업은 실행하지 않았습니다. get_screen으로 최신 상태를 확인한 뒤 최신 요청만 처리하세요.' };
}

function isCancelled(output: unknown): boolean {
  return typeof output === 'object' && output !== null && (output as { cancelled?: unknown }).cancelled === true;
}
