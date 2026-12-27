import type { CartLine, DiningMode, Draft, KioskSnapshot, MenuItem, Screen, StoreSettings } from '@shared/types';

// assistant가 키오스크를 바라보는 창구. 실제 환경에서는 store와 DOM에 연결되고, test에서는 모의 키오스크에 연결된다.
export interface KioskView {
  screen: Screen;
  revision: number;
  category: string;
  diningMode: DiningMode | null;
  draft: Draft | null;
  cart: CartLine[];
  menu: MenuItem[];
  history: Screen[];
  helpMode: boolean;
  settings?: StoreSettings;
  orderNumber?: number | null;
  sessionId?: string;
  storeId?: string;
}

export interface PressResult {
  ok: boolean;
  error?: string;
}

export interface KioskPort {
  view(): KioskView;
  snapshot(): KioskSnapshot;
  // 해당 data-action-id를 가진 실제 버튼이 현재 화면에 존재하는지 확인한다.
  has(actionId: string): boolean;
  // 캐릭터가 이동해서 실제 버튼을 누르고, 상태가 변경된 것을 확인한 뒤에 resolve한다. 취소되면 AbortError를 던진다.
  press(actionId: string, signal: AbortSignal): Promise<PressResult>;
  endAssistance(): void;
}

export interface Speaker {
  say(text: string): void;
}

export type AssetState =
  | 'idle'
  | 'greeting'
  | 'listening'
  | 'speaking_1'
  | 'speaking_2'
  | 'speaking_3'
  | 'thinking'
  | 'smiling'
  | 'pointing_up'
  | 'pointing_down'
  | 'pointing_left'
  | 'pointing_right'
  | 'pointing_up_left'
  | 'pointing_up_right'
  | 'pointing_down_left'
  | 'pointing_down_right'
  | 'walking_1'
  | 'walking_2'
  | 'pressing'
  | 'confirming'
  | 'success'
  | 'goodbye';

export const ASSET_STATES: AssetState[] = [
  'idle', 'greeting', 'listening', 'speaking_1', 'speaking_2', 'speaking_3', 'thinking', 'smiling',
  'pointing_up', 'pointing_down', 'pointing_left', 'pointing_right',
  'pointing_up_left', 'pointing_up_right', 'pointing_down_left', 'pointing_down_right',
  'walking_1', 'walking_2', 'pressing', 'confirming', 'success', 'goodbye',
];

export type CharState =
  | 'IDLE' | 'GREETING' | 'LISTENING' | 'THINKING' | 'SPEAKING' | 'MOVING'
  | 'POINTING' | 'PRESSING' | 'CONFIRMING' | 'SUCCESS' | 'ERROR';

export interface LineTarget {
  itemId: string;
  isSet?: boolean;
  sideId?: string;
  drinkId?: string;
  optionIds?: string[];
  quantity?: number;
}

export class AbortedError extends Error {
  constructor() {
    super('aborted');
    this.name = 'AbortError';
  }
}

export function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw new AbortedError();
}

export function isAbort(e: unknown): boolean {
  return e instanceof Error && e.name === 'AbortError';
}
