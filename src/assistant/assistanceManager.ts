// Assistance Manager: 규칙 기반으로 사용자의 정체와 반복 행동을 감지한다. DOM에 의존하지 않으므로 단독으로 test할 수 있다.
import type { Screen } from '@shared/types';

export interface AssistanceSettings {
  idleHelpSeconds: number;
  revisitThreshold: number;
  bounceThreshold: number;
  repeatTapThreshold: number;
  helpCooldownSeconds: number;
}

export const DEFAULT_ASSISTANCE: AssistanceSettings = { idleHelpSeconds: 15, revisitThreshold: 3, bounceThreshold: 2, repeatTapThreshold: 3, helpCooldownSeconds: 60 };

export type StallReason = 'idle' | 'revisit' | 'bounce' | 'repeat_fail';

const NO_OFFER: Screen[] = ['payment', 'done'];

export class AssistanceManager {
  private lastInputAt = 0;
  private visits: { screen: Screen; at: number }[] = [];
  private failedTaps: number[] = [];
  private quietUntil = 0;
  private started = false;

  // debug panel이 마지막 입력 이후의 경과 시간을 표시할 때 사용한다.
  static current: AssistanceManager | null = null;

  constructor(private settings: () => AssistanceSettings) {
    AssistanceManager.current = this;
  }

  idleSeconds(now: number): number {
    return Math.max(0, Math.floor((now - this.lastInputAt) / 1000));
  }

  // 시연 도구의 표시용: 마지막 입력 이후의 경과 시간(ms), 현재 화면의 제안 기준(초), 다시 제안하기까지 남은 대기 시간(초)
  idleMs(now: number): number {
    return Math.max(0, now - this.lastInputAt);
  }

  thresholdSeconds(screen: Screen): number {
    return this.settings().idleHelpSeconds * (screen === 'menu' ? 1.3 : 1);
  }

  cooldownSeconds(now: number): number {
    return Math.max(0, (this.quietUntil - now) / 1000);
  }

  reset(now: number) {
    this.lastInputAt = now;
    this.visits = [];
    this.failedTaps = [];
    this.quietUntil = 0;
    this.started = false;
  }

  onScreen(screen: Screen, now: number) {
    this.visits.push({ screen, at: now });
    if (this.visits.length > 12) this.visits.shift();
    this.lastInputAt = now;
    if (screen !== 'start') this.started = true;
  }

  // progressed: 이 입력으로 주문 상태가 실제로 바뀌었는지 여부
  onInput(progressed: boolean, now: number) {
    this.lastInputAt = now;
    this.started = true;
    if (progressed) this.failedTaps = [];
    else this.failedTaps.push(now);
  }

  // 도움을 제안했거나 사용자가 거절했을 때 호출한다. cooldown 동안에는 다시 제안하지 않는다.
  quiet(now: number) {
    this.quietUntil = now + this.settings().helpCooldownSeconds * 1000;
    this.lastInputAt = now;
    this.failedTaps = [];
    this.visits = this.visits.slice(-1);
  }

  check(screen: Screen, now: number): StallReason | null {
    const s = this.settings();
    if (now < this.quietUntil || NO_OFFER.includes(screen)) return null;
    this.failedTaps = this.failedTaps.filter((t) => now - t <= 10_000);
    if (this.failedTaps.length >= s.repeatTapThreshold) return 'repeat_fail';
    const recent = this.visits.filter((v) => now - v.at <= 30_000);
    if (recent.filter((v) => v.screen === screen).length >= s.revisitThreshold) return 'revisit';
    // 동일한 두 화면 사이의 왕복: A→B→A→B→A는 2회 왕복
    const need = s.bounceThreshold * 2 + 1;
    const tail = this.visits.slice(-need).map((v) => v.screen);
    if (tail.length === need && tail[0] !== tail[1] && tail.every((x, i) => x === tail[i % 2])) return 'bounce';
    // 메뉴 화면에서는 메뉴를 읽고 있을 가능성이 있으므로 조금 더 기다린다.
    const idleMs = s.idleHelpSeconds * 1000 * (screen === 'menu' ? 1.3 : 1);
    if (now - this.lastInputAt >= idleMs) return 'idle';
    return null;
  }
}
