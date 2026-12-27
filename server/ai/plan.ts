// 안내원 AI의 조작 계획. 모델이 누를 버튼(data-action-id)을 JSON으로 출력하고, 서버가 검증한 뒤에 키오스크에 전달한다.
import type { KioskSnapshot, MenuItem } from '../../shared/types';
import { buildSystemPrompt } from './systemPrompt';
import { buildKnowledge } from './knowledge';

export interface PlanRequest {
  sessionId?: string;
  utterance: string;
  snapshot: KioskSnapshot;
  history?: { role: 'user' | 'assistant'; text: string }[];
}
export interface PlanResponse {
  say: string;
  actions: { press: string }[];
  continue: boolean;
  model: string;
}

const PLAN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['say', 'actions', 'continue'],
  properties: {
    say: { type: 'string', description: '사용자에게 하는 짧은 한국어 존댓말 한두 문장' },
    actions: {
      type: 'array',
      description: '현재 화면에서 순서대로 누를 버튼',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['press'],
        properties: { press: { type: 'string', description: 'availableActions에 있는 버튼 ID' } },
      },
    },
    continue: { type: 'boolean', description: '버튼을 누른 뒤에 새 화면 상태로 작업을 이어서 해야 하면 true' },
  },
} as const;

// AI는 결제 수단을 고르는 버튼까지만 누를 수 있다. 결제를 승인하는 버튼(pay-test-complete, virtual-*)은 누를 수 없다.
export const isBlockedAction = (id: string) =>
  id.startsWith('virtual-') || (id.startsWith('pay-') && !/^pay-(card|check|easy|cash)$/.test(id));

// 모델의 출력을 검증한다. 현재 화면에 없는 버튼과 결제 승인 버튼은 제거한다(AI에게는 결제 승인 권한이 없다).
export function sanitizePlan(raw: unknown, availableActions: string[]): Omit<PlanResponse, 'model'> {
  const plan = (raw ?? {}) as { say?: unknown; actions?: unknown; continue?: unknown };
  const allowed = new Set(availableActions);
  const actions = (Array.isArray(plan.actions) ? plan.actions : [])
    .map((a) => (a && typeof a === 'object' ? String((a as { press?: unknown }).press ?? '') : ''))
    .filter((id) => allowed.has(id) && !isBlockedAction(id))
    .slice(0, 10)
    .map((press) => ({ press }));
  return {
    say: typeof plan.say === 'string' ? plan.say.slice(0, 300) : '',
    actions,
    // 누를 수 있는 버튼이 하나도 없으면 반복 호출을 멈춘다
    continue: Boolean(plan.continue) && actions.length > 0,
  };
}

export async function requestPlan(
  apiKey: string,
  model: string,
  storeName: string,
  menu: MenuItem[],
  body: PlanRequest,
): Promise<PlanResponse> {
  const history = (body.history ?? []).slice(-12).map((h) => ({
    role: h.role === 'assistant' ? ('assistant' as const) : ('user' as const),
    content: String(h.text ?? '').slice(0, 500),
  }));
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      instructions: `${buildSystemPrompt(storeName, menu)}\n\n${buildKnowledge(menu)}\n\n위의 매장 지식에 있는 질문에는 "확인해 보겠습니다"라고 미루지 말고, say에 바로 대답하세요. 질문에 대답만 하는 경우에는 버튼을 누르지 않아도 됩니다.`,
      input: [
        ...history,
        {
          role: 'user',
          content: `사용자의 요청: ${body.utterance.slice(0, 1000)}\n\n현재 화면 상태(snapshot):\n${JSON.stringify(body.snapshot)}`,
        },
      ],
      text: { format: { type: 'json_schema', name: 'kiosk_plan', schema: PLAN_SCHEMA, strict: true } },
      store: false,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const json: any = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`AI 응답 실패(${response.status}): ${json?.error?.message ?? ''}`);
  const text: string =
    json.output_text ??
    (json.output ?? [])
      .flatMap((item: any) => item.content ?? [])
      .filter((part: any) => part.type === 'output_text')
      .map((part: any) => part.text)
      .join('');
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('AI가 올바른 JSON을 출력하지 않았습니다.');
  }
  return { ...sanitizePlan(parsed, body.snapshot.availableActions ?? []), model };
}
