import type { EventType, InteractionEvent, Screen } from '@shared/types';
import { currentSource } from './inputSource';

interface EventContext {
  storeId: string;
  sessionId: string;
  getScreen: () => Screen | undefined;
}

const ctx: EventContext = { storeId: '', sessionId: '', getScreen: () => undefined };
let queue: InteractionEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<(event: InteractionEvent) => void>();

// store가 매장, 세션, 현재 화면을 알려 준다. (store와 순환 참조가 생기지 않도록 분리했다)
export function configureEvents(patch: Partial<EventContext>) {
  Object.assign(ctx, patch);
}

// 디버그 패널처럼 event를 화면에서 바로 확인해야 하는 곳에서 사용한다.
export function onEvent(listener: (event: InteractionEvent) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function logEvent(type: EventType, data?: Record<string, unknown>) {
  if (!ctx.storeId || !ctx.sessionId) return;
  const { actionId, ...rest } = data ?? {};
  const event: InteractionEvent = {
    storeId: ctx.storeId,
    sessionId: ctx.sessionId,
    type,
    screen: ctx.getScreen(),
    actionId: typeof actionId === 'string' ? actionId : undefined,
    source: currentSource(),
    at: new Date().toISOString(),
    data: Object.keys(rest).length ? rest : undefined,
  };
  queue.push(event);
  listeners.forEach((listener) => listener(event));
  if (!timer) timer = setTimeout(flushEvents, 1000);
}

export async function flushEvents() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!queue.length) return;
  const batch = queue;
  queue = [];
  try {
    const res = await fetch(`/api/stores/${batch[0].storeId}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: batch }),
      keepalive: true,
    });
    if (!res.ok) throw new Error(String(res.status));
  } catch {
    // 서버에 연결할 수 없으면 다음 전송 때 다시 시도한다. 무한히 쌓이지 않도록 최근 500개만 보관한다.
    queue = [...batch, ...queue].slice(-500);
  }
}
