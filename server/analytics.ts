// 대시보드와 접근성 분석. 모든 수치는 저장된 주문과 event에서 계산하며, 예시 데이터는 isDemoSeed로 구분한다.
import type { InteractionEvent, Order, Screen } from '../shared/types';
import type { AnalyticsResponse, DashboardResponse, GroupStats, StatSource } from './api-types';
import type { Db } from './db';

const bySource = <T extends { isDemoSeed?: boolean }>(rows: T[], source: StatSource) =>
  source === 'all' ? rows : rows.filter((r) => (source === 'seed' ? r.isDemoSeed : !r.isDemoSeed));

const avg = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const round = (value: number | null, digits = 1) => (value === null ? null : +value.toFixed(digits));
const localDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

interface SessionSummary {
  id: string;
  events: InteractionEvent[];
  startedAt: string;
  ai: boolean;
  completed: boolean;
  abandoned: boolean;
  touches: number;
  durationSec: number;
  screens: Set<Screen>;
}

function summarizeSessions(events: InteractionEvent[], orders: Order[]): SessionSummary[] {
  const groups = new Map<string, InteractionEvent[]>();
  for (const event of events) {
    if (!groups.has(event.sessionId)) groups.set(event.sessionId, []);
    groups.get(event.sessionId)!.push(event);
  }
  const paidSessions = new Set(orders.filter((o) => o.paymentStatus === 'approved').map((o) => o.sessionId));
  const aiTypes = new Set(['help_accepted', 'voice_started', 'ai_action']);
  return [...groups.entries()].map(([id, list]) => {
    list.sort((a, b) => a.at.localeCompare(b.at));
    const completed = paidSessions.has(id) || list.some((e) => e.type === 'payment_completed' && (e.data?.result ?? 'approved') === 'approved');
    return {
      id,
      events: list,
      startedAt: list[0].at,
      ai: list.some((e) => aiTypes.has(e.type)),
      completed,
      abandoned: !completed && list.some((e) => e.type === 'order_abandoned' || e.type === 'session_end'),
      touches: list.filter((e) => e.type === 'user_touch').length,
      durationSec: (new Date(list[list.length - 1].at).getTime() - new Date(list[0].at).getTime()) / 1000,
      screens: new Set(list.filter((e) => e.type === 'screen_view' && e.screen).map((e) => e.screen!)),
    };
  });
}

function groupStats(sessions: SessionSummary[]): GroupStats {
  const completed = sessions.filter((s) => s.completed);
  // 진행 중인 세션은 완료율과 포기율의 분모에서 제외한다
  const finished = sessions.filter((s) => s.completed || s.abandoned);
  return {
    sessions: sessions.length,
    completedOrders: completed.length,
    avgDurationSec: round(avg(completed.map((s) => s.durationSec))),
    medianDurationSec: round(median(completed.map((s) => s.durationSec))),
    avgTouches: round(avg(completed.map((s) => s.touches))),
    completionRate: finished.length ? round(completed.length / finished.length, 3) : null,
    abandonRate: finished.length ? round(1 - completed.length / finished.length, 3) : null,
  };
}

export function buildDashboard(db: Db, storeId: string, source: StatSource): DashboardResponse {
  const storeOrders = db.orders.filter((o) => o.storeId === storeId);
  const orders = bySource(storeOrders, source);
  const today = localDate(new Date().toISOString());
  const paidToday = orders.filter((o) => o.paymentStatus === 'approved' && localDate(o.createdAt) === today);
  const eventsToday = bySource(db.events.filter((e) => e.storeId === storeId), source).filter((e) => localDate(e.at) === today);
  const sessions = summarizeSessions(eventsToday, orders);
  const finished = sessions.filter((s) => s.completed || s.abandoned);
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, orders: 0, sales: 0 }));
  const menuStats = new Map<string, { itemId: string; name: string; quantity: number; sales: number }>();
  for (const order of paidToday) {
    const slot = hourly[new Date(order.createdAt).getHours()];
    slot.orders += 1;
    slot.sales += order.totalPrice;
    for (const item of order.items) {
      const stat = menuStats.get(item.itemId) ?? { itemId: item.itemId, name: item.name, quantity: 0, sales: 0 };
      stat.quantity += item.quantity;
      stat.sales += item.linePrice;
      menuStats.set(item.itemId, stat);
    }
  }
  const todaySales = paidToday.reduce((sum, o) => sum + o.totalPrice, 0);
  return {
    source,
    measuredOrderCount: storeOrders.filter((o) => !o.isDemoSeed).length,
    seedOrderCount: storeOrders.filter((o) => o.isDemoSeed).length,
    todaySales,
    todayOrders: paidToday.length,
    avgOrderValue: paidToday.length ? Math.round(todaySales / paidToday.length) : 0,
    avgDurationSec: round(avg(paidToday.map((o) => o.durationSec))) ?? 0,
    aiUsageRate: paidToday.length ? round(paidToday.filter((o) => o.aiUsed).length / paidToday.length, 3) : null,
    aiInterventions: eventsToday.filter((e) => e.type === 'ai_action').length,
    completionRate: finished.length ? round(finished.filter((s) => s.completed).length / finished.length, 3) : null,
    hourly,
    topMenu: [...menuStats.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 8),
    recentOrders: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10),
  };
}

const FUNNEL: Screen[] = ['start', 'menu', 'cart', 'confirm', 'payMethod', 'payment', 'done'];

export function buildAnalytics(db: Db, storeId: string, source: StatSource): AnalyticsResponse {
  const storeEvents = db.events.filter((e) => e.storeId === storeId);
  const events = bySource(storeEvents, source);
  const orders = bySource(db.orders.filter((o) => o.storeId === storeId), source);
  const sessions = summarizeSessions(events, orders);
  const count = (type: InteractionEvent['type']) => events.filter((e) => e.type === type).length;

  // 화면별 체류 시간: 각 screen_view부터 같은 세션의 다음 screen_view(또는 세션의 마지막 event)까지의 시간
  const dwell = new Map<Screen, { total: number; views: number }>();
  const heat = new Map<string, { screen: Screen; hour: number; total: number; views: number }>();
  const revisits = new Map<Screen, number>();
  for (const session of sessions) {
    const views = session.events.filter((e) => e.type === 'screen_view' && e.screen);
    const seen = new Set<Screen>();
    views.forEach((view, index) => {
      const end = views[index + 1]?.at ?? session.events[session.events.length - 1].at;
      const seconds = Math.max(0, (new Date(end).getTime() - new Date(view.at).getTime()) / 1000);
      const screen = view.screen!;
      const d = dwell.get(screen) ?? { total: 0, views: 0 };
      d.total += seconds;
      d.views += 1;
      dwell.set(screen, d);
      const hour = new Date(view.at).getHours();
      const key = `${screen}:${hour}`;
      const h = heat.get(key) ?? { screen, hour, total: 0, views: 0 };
      h.total += seconds;
      h.views += 1;
      heat.set(key, h);
      if (seen.has(screen)) revisits.set(screen, (revisits.get(screen) ?? 0) + 1);
      seen.add(screen);
    });
  }
  const screenDwell = [...dwell.entries()]
    .map(([screen, d]) => ({ screen, avgSec: +(d.total / d.views).toFixed(1), totalSec: Math.round(d.total), views: d.views }))
    .sort((a, b) => b.avgSec - a.avgSec);

  const hourlyAi = Array.from({ length: 24 }, (_, hour) => ({ hour, aiSessions: 0, touchSessions: 0 }));
  const daily = new Map<string, SessionSummary[]>();
  for (const session of sessions) {
    const slot = hourlyAi[new Date(session.startedAt).getHours()];
    if (session.ai) slot.aiSessions += 1;
    else slot.touchSessions += 1;
    const date = localDate(session.startedAt);
    if (!daily.has(date)) daily.set(date, []);
    daily.get(date)!.push(session);
  }

  const usage = bySource(db.aiUsage.filter((u) => u.storeId === storeId), source);
  const aiTotalSeconds = usage.reduce((sum, u) => sum + u.seconds, 0);
  const aiTotalCost = +usage.reduce((sum, u) => sum + u.estimatedCost, 0).toFixed(4);
  const usageSessions = new Set(usage.map((u) => u.sessionId)).size;
  const helpOffered = count('help_offered');
  const helpAccepted = count('help_accepted');

  return {
    source,
    measuredSessionCount: new Set(storeEvents.filter((e) => !e.isDemoSeed).map((e) => e.sessionId)).size,
    seedSessionCount: new Set(storeEvents.filter((e) => e.isDemoSeed).map((e) => e.sessionId)).size,
    touch: groupStats(sessions.filter((s) => !s.ai)),
    ai: groupStats(sessions.filter((s) => s.ai)),
    helpOffered,
    helpAccepted,
    helpAcceptRate: helpOffered ? round(helpAccepted / helpOffered, 3) : null,
    aiActions: count('ai_action'),
    aiInterruptions: count('ai_interrupted'),
    screenDwell,
    mostStuckScreen: screenDwell.find((s) => s.screen !== 'done')?.screen ?? null,
    revisitScreens: [...revisits.entries()].map(([screen, n]) => ({ screen, revisits: n })).sort((a, b) => b.revisits - a.revisits),
    hourlyAi,
    funnel: FUNNEL.map((step) => ({ step, sessions: sessions.filter((s) => s.screens.has(step) || (step === 'done' && s.completed)).length })),
    dwellHeatmap: [...heat.values()].map((h) => ({ screen: h.screen, hour: h.hour, avgSec: +(h.total / h.views).toFixed(1) })),
    dailyCompletion: [...daily.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, list]) => {
        const finished = list.filter((s) => s.completed || s.abandoned);
        return { date, sessions: list.length, completionRate: finished.length ? round(finished.filter((s) => s.completed).length / finished.length, 3) : null };
      }),
    aiTotalSeconds,
    aiTotalCost,
    aiCostPerSession: usageSessions ? +(aiTotalCost / usageSessions).toFixed(4) : null,
  };
}
