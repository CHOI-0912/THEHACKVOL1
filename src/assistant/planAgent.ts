// 기본 경로: 서버의 /assistant/plan(AI 모델)이 JSON으로 "누를 버튼"을 출력하고, 안내원이 그 버튼을 실제로 누른다.
import type { KioskSnapshot } from '@shared/types';
import { isAbort, type KioskPort, type Speaker } from './types';

export interface PlanRequest {
  sessionId?: string;
  utterance: string;
  snapshot: KioskSnapshot;
  history: { role: 'user' | 'assistant'; text: string }[];
}

export interface PlanResponse {
  say: string;
  actions: { press: string }[];
  continue: boolean;
  model: string;
}

export class DemoModeError extends Error {
  constructor() {
    super('AI API key가 설정되지 않아 데모 모드로 동작합니다.');
    this.name = 'DemoModeError';
  }
}

export interface PlanLog {
  request: PlanRequest;
  response?: PlanResponse;
  error?: string;
  ms: number;
  discarded?: boolean;
}

export type FetchPlan = (req: PlanRequest, signal: AbortSignal) => Promise<PlanResponse>;

const MAX_ROUNDS = 12;
// 결제 수단을 고르는 버튼까지만 허용하고, 결제를 승인하는 버튼은 건너뛴다.
const FORBIDDEN = (id: string) => id.startsWith('virtual-') || (id.startsWith('pay-') && !/^pay-(card|check|easy|cash)$/.test(id));

export class PlanAgent {
  private ctl?: AbortController;
  history: PlanRequest['history'] = [];
  onPlan?: (log: PlanLog) => void;
  onBusy?: (busy: boolean) => void;

  constructor(private port: KioskPort, private speaker: Speaker, private fetchPlan: FetchPlan) {}

  get busy() {
    return !!this.ctl && !this.ctl.signal.aborted;
  }

  // 진행 중인 요청과 조작을 중단한다. 실제로 중단한 작업이 있으면 true를 반환한다.
  interrupt(): boolean {
    const was = this.busy;
    this.ctl?.abort();
    this.ctl = undefined;
    if (was) this.onBusy?.(false);
    return was;
  }

  reset() {
    this.interrupt();
    this.history = [];
  }

  async handle(utterance: string): Promise<void> {
    this.interrupt();
    const ctl = new AbortController();
    this.ctl = ctl;
    const signal = ctl.signal;
    this.onBusy?.(true);
    this.history.push({ role: 'user', text: utterance });
    try {
      let discards = 0;
      for (let round = 0; round < MAX_ROUNDS; round++) {
        const snapshot = this.port.snapshot();
        const request: PlanRequest = { sessionId: this.port.view().sessionId, utterance, snapshot, history: this.history.slice(-12) };
        const started = Date.now();
        let plan: PlanResponse;
        try {
          plan = await this.fetchPlan(request, signal);
        } catch (e) {
          if (!isAbort(e) && !signal.aborted) this.onPlan?.({ request, error: e instanceof Error ? e.message : String(e), ms: Date.now() - started });
          throw e;
        }
        if (signal.aborted) return;
        // 응답을 기다리는 동안 화면이 바뀌었다면, 오래된 계획이므로 폐기하고 최신 상태로 다시 요청한다.
        if (this.port.view().revision !== snapshot.revision) {
          this.onPlan?.({ request, response: plan, ms: Date.now() - started, discarded: true });
          if (++discards > 3) break;
          round--;
          continue;
        }
        this.onPlan?.({ request, response: plan, ms: Date.now() - started });
        if (plan.say) {
          this.speaker.say(plan.say);
          this.history.push({ role: 'assistant', text: plan.say });
        }
        const pressed: string[] = [];
        for (const action of plan.actions ?? []) {
          const id = action?.press;
          if (typeof id !== 'string' || FORBIDDEN(id)) continue; // 결제 승인 권한은 AI에게 없다.
          if (!this.port.has(id)) {
            pressed.push(`${id}(화면에 없음)`);
            break;
          }
          const r = await this.port.press(id, signal);
          if (signal.aborted) return;
          pressed.push(r.ok ? id : `${id}(실패: ${r.error})`);
          if (!r.ok) break;
        }
        if (pressed.length) this.history.push({ role: 'assistant', text: `[방금 누른 버튼: ${pressed.join(', ')}]` });
        if (!plan.continue || !(plan.actions ?? []).length) break;
      }
    } catch (e) {
      if (isAbort(e) || signal.aborted) return;
      throw e;
    } finally {
      if (this.ctl === ctl) {
        this.ctl = undefined;
        this.onBusy?.(false);
      }
    }
  }
}
