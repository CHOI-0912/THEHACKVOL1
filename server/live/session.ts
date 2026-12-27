// GPT-Live 세션 생성. 브라우저의 SDP offer를 받아서 POST /v1/live/sessions를 호출하고 SDP answer를 돌려준다.
// API key는 이 module 안에서만 사용하며, 응답과 log에 포함하지 않는다.
// 요청 형식은 실제 API 호출로 확인했다(201 응답, 2026-12-27).
import type { MenuItem } from '../../shared/types';
import { buildBackendInstructions, buildGreetingInput, buildLiveInstructions } from './prompts';
import { buildKnowledge } from '../ai/knowledge';

export const LIVE_SESSIONS_URL = 'https://api.openai.com/v1/live/sessions';
// 지정한 delegation 모델이 거부될 때 사용하는, 공식 문서의 권장 모델
export const FALLBACK_DELEGATION_MODEL = 'gpt-6-luna';

export interface LiveToolDefinition {
  type: 'function';
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  strict: true;
}

export interface LiveSessionRequest {
  apiKey: string;
  liveModel: string;
  delegationModel: string;
  voice: string;
  storeName: string;
  menu: MenuItem[];
  allowedTools: Set<string>;
  // 브라우저가 보낸 요청 body
  body: {
    sdp?: unknown;
    tools?: unknown;
    instructions?: unknown; // 매장별 추가 지침(선택). 기본 지침 뒤에 덧붙인다
    context?: unknown; // 연결 시점의 화면 상태 요약(선택)
    greet?: unknown; // false이면 먼저 인사하지 않는다
    delegationFallback?: unknown; // true이면 처음부터 권장 모델을 사용한다
  };
  fetchImpl?: typeof fetch;
}

export type LiveSessionResult =
  | { ok: true; status: 201; body: { session: { id: string; model: string; delegationModel: string; voice: string }; transport: { type: 'webrtc'; sdp: string } } }
  | { ok: false; status: number; error: string; detail: string | null; upstreamStatus?: number };

// 등록된 도구 이름만 통과시킨다.
export function sanitizeTools(raw: unknown, allowed: Set<string>): LiveToolDefinition[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((tool) => tool && typeof tool.name === 'string' && allowed.has(tool.name))
    .map((tool) => ({
      type: 'function' as const,
      name: tool.name as string,
      description: String(tool.description ?? ''),
      parameters: (tool.parameters as Record<string, unknown>) ?? { type: 'object', properties: {}, required: [], additionalProperties: false },
      strict: true as const,
    }));
}

export function buildSessionConfig(req: LiveSessionRequest, delegationModel: string) {
  const extra = typeof req.body.instructions === 'string' ? `\n\n# 매장 추가 지침\n${req.body.instructions.slice(0, 4000)}` : '';
  const context = typeof req.body.context === 'string' ? req.body.context.slice(0, 1500) : undefined;
  const session: Record<string, unknown> = {
    model: req.liveModel,
    instructions: `${buildLiveInstructions(req.storeName)}\n\n${buildKnowledge(req.menu)}${extra}`,
    audio: { output: { voice: req.voice } },
    speech_eagerness: 'low',
    delegation: {
      type: 'responses',
      responses: {
        model: delegationModel,
        instructions: `${buildBackendInstructions(req.storeName, req.menu)}\n\n${buildKnowledge(req.menu)}`,
        tools: sanitizeTools(req.body.tools, req.allowedTools),
        tool_choice: 'auto',
        parallel_tool_calls: false,
      },
    },
  };
  if (req.body.greet !== false) {
    session.input = [{ type: 'message', role: 'developer', content: [{ type: 'input_text', text: buildGreetingInput(context) }] }];
  } else if (context) {
    session.input = [{ type: 'message', role: 'developer', content: [{ type: 'input_text', text: `현재 화면 상태:\n${context}\n고객이 말할 때까지 조용히 기다리세요.` }] }];
  }
  return session;
}

export async function createLiveSession(req: LiveSessionRequest): Promise<LiveSessionResult> {
  const sdp = req.body.sdp;
  if (typeof sdp !== 'string' || !sdp.trim()) return { ok: false, status: 400, error: 'WebRTC SDP offer가 필요합니다.', detail: null };
  const doFetch = req.fetchImpl ?? fetch;
  const call = (delegationModel: string) =>
    doFetch(LIVE_SESSIONS_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${req.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ session: buildSessionConfig(req, delegationModel), transport: { type: 'webrtc', sdp } }),
      signal: AbortSignal.timeout(20_000),
    });

  let delegationModel = req.body.delegationFallback === true ? FALLBACK_DELEGATION_MODEL : req.delegationModel;
  try {
    let upstream = await call(delegationModel);
    if (!upstream.ok && upstream.status >= 400 && upstream.status < 500 && upstream.status !== 401 && upstream.status !== 429 && delegationModel !== FALLBACK_DELEGATION_MODEL) {
      // 지정한 delegation 모델이 거부되면 권장 모델로 한 번 더 시도한다
      delegationModel = FALLBACK_DELEGATION_MODEL;
      upstream = await call(delegationModel);
    }
    const data: any = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return { ok: false, status: 502, error: '실시간 음성 세션을 생성하지 못했습니다.', detail: data?.error?.message ?? null, upstreamStatus: upstream.status };
    }
    if (typeof data?.transport?.sdp !== 'string') {
      return { ok: false, status: 502, error: '실시간 음성 세션의 응답 형식이 올바르지 않습니다.', detail: null, upstreamStatus: upstream.status };
    }
    return {
      ok: true,
      status: 201,
      body: { session: { id: String(data.session?.id ?? ''), model: req.liveModel, delegationModel, voice: req.voice }, transport: { type: 'webrtc', sdp: data.transport.sdp } },
    };
  } catch (e) {
    return { ok: false, status: 502, error: '실시간 음성 서버에 연결하지 못했습니다.', detail: e instanceof Error ? e.name : null };
  }
}
