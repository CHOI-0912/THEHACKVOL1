// 데모 모드 agent: 규칙 기반 해석기의 결과를 실제 AI와 동일한 tool로 실행한다. 미리 작성한 문구는 화면에 "데모 모드"로 표시된다.
import { ContextManager } from './contextManager';
import { parseUtterance, type Intent } from './demoInterpreter';
import { findItem } from './menuSearch';
import type { NeedInfo } from './orderDriver';
import { ToolRuntime, type ToolResult } from './tools';
import { isAbort, type KioskPort, type LineTarget, type Speaker } from './types';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
let seq = 0;

export class DemoAgent {
  private ctl?: AbortController;
  private inflight?: LineTarget; // 방금 중단된 조작의 목표. 정정 요청이 구성(세트, 음료, 수량)을 이어받는 데 사용한다.
  onBusy?: (busy: boolean) => void;

  constructor(private port: KioskPort, private tools: ToolRuntime, private ctx: ContextManager, private speaker: Speaker) {}

  get busy() {
    return !!this.ctl && !this.ctl.signal.aborted;
  }

  interrupt(): boolean {
    const was = this.busy;
    this.ctl?.abort();
    this.ctl = undefined;
    if (was) this.onBusy?.(false);
    return was;
  }

  reset() {
    this.interrupt();
    this.ctx.reset();
    this.tools.reset();
  }

  async handle(text: string): Promise<void> {
    if (!this.busy) this.inflight = undefined;
    this.interrupt();
    const ctl = new AbortController();
    this.ctl = ctl;
    this.onBusy?.(true);
    try {
      const v = this.port.view();
      const intents = parseUtterance(text, v.menu, {
        screen: v.screen,
        hasDraft: !!v.draft,
        pendingNeed: this.ctx.pending?.need,
        hasRecommendation: this.ctx.lastRecommended.length > 0,
      });
      for (const intent of intents) {
        if (ctl.signal.aborted) return;
        await this.exec(intent, ctl.signal);
      }
    } catch (e) {
      if (!isAbort(e)) throw e;
    } finally {
      if (this.ctl === ctl) {
        this.ctl = undefined;
        this.onBusy?.(false);
      }
    }
  }

  private name(id?: string) {
    return findItem(this.port.view().menu, id ?? '')?.name ?? '';
  }

  private say(text: string) {
    // 메뉴 이름 뒤 조사를 음성으로 읽을 때도 자연스럽게 이어 준다.
    this.speaker.say(text.replace(/([가-힣])\(으\)로/g, (_, last: string) => {
      const final = (last.charCodeAt(0) - 0xac00) % 28;
      return last + (final === 0 || final === 8 ? '로' : '으로');
    }).replaceAll('(으)로', '로'));
  }

  private ask(need: NeedInfo, target: LineTarget) {
    const menu = this.port.view().menu;
    if (need === 'dining_mode') this.say('포장하시나요, 매장에서 드시나요?');
    else if (need === 'set_or_single') this.say(`${this.name(target.itemId)}, 세트로 드릴까요, 단품으로 드릴까요?`);
    else {
      const drinks = menu.filter((m) => m.category === 'drink' && !m.soldOut).slice(0, 2).map((m) => m.name);
      this.say(drinks.length === 2 ? `음료는 ${drinks[0]}와 ${drinks[1]} 중 어떤 게 좋으세요?` : '음료는 어떤 걸로 드릴까요?');
    }
  }

  // 화면에서 이미 선택된 값(사용자가 직접 터치한 선택 포함)을 존중해서 목표에 합친다.
  private mergeDraft(t: LineTarget): LineTarget {
    const d = this.port.view().draft;
    if (!d || d.itemId !== t.itemId) return t;
    return { ...t, isSet: t.isSet ?? d.isSet ?? undefined, sideId: t.sideId ?? d.sideId, drinkId: t.drinkId ?? d.drinkId, optionIds: [...new Set([...(t.optionIds ?? []), ...d.optionIds])] };
  }

  private async addLines(lines: LineTarget[], signal: AbortSignal, announce = true): Promise<boolean> {
    if (announce && lines.length) {
      const names = lines.map((l) => `${this.name(l.itemId)}${l.isSet ? ' 세트' : ''}`).filter(Boolean);
      if (names.length) this.say(`네, ${[...new Set(names)].join(', ')}(으)로 준비해 드릴게요.`);
    }
    const done: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const t = this.mergeDraft(lines[i]);
      this.inflight = t;
      const r = await this.tools.run('add_to_cart', { ...t, requestId: `demo-${++seq}` }, signal);
      if (r.cancelled) return false;
      this.inflight = undefined;
      if (r.needInfo) {
        this.ctx.pending = { target: t, need: r.needInfo as NeedInfo, rest: lines.slice(i + 1) };
        this.ask(r.needInfo as NeedInfo, t);
        return false;
      }
      if (!r.success) this.say(`죄송해요. ${r.error ?? '담지 못했어요.'}`);
      else done.push(`${this.name(t.itemId)}${t.isSet ? ' 세트' : ''} ${t.quantity ?? 1}개`);
    }
    this.ctx.pending = undefined;
    if (done.length) this.say(`${done.join(', ')} 담았어요. 더 필요하신 게 있으세요?`);
    return true;
  }

  private async resume(patch: Partial<LineTarget>, signal: AbortSignal) {
    const p = this.ctx.pending;
    const d = this.port.view().draft;
    const base: LineTarget | undefined = p?.target ?? (d ? { itemId: d.itemId, quantity: d.quantity } : undefined);
    if (!base) return false;
    const rest = p?.rest ?? [];
    this.ctx.pending = undefined;
    await this.addLines([{ ...base, ...patch }, ...rest], signal, false);
    return true;
  }

  private lastLine() {
    const cart = this.port.view().cart;
    return cart.find((l) => l.lineId === this.ctx.lastLineId) ?? cart[cart.length - 1];
  }

  private fail(r: ToolResult) {
    if (!r.cancelled) this.say(`죄송해요. ${r.error ?? '처리하지 못했어요.'}`);
  }

  private async exec(intent: Intent, signal: AbortSignal): Promise<void> {
    const port = this.port;
    const v = port.view();
    const run = (name: string, args: unknown = {}) => this.tools.run(name, args, signal);
    switch (intent.type) {
      case 'dining': {
        const r = await run('navigate', { target: intent.mode });
        if (!r.success) return this.fail(r);
        if (this.ctx.pending?.need === 'dining_mode') await this.resume({}, signal);
        else this.say(intent.mode === 'take_out' ? '네, 포장으로 준비해 드릴게요. 주문하신 내용이 맞으세요?' : '네, 매장에서 드시는 걸로 할게요. 주문하신 내용이 맞으세요?');
        return;
      }
      case 'order':
        await this.addLines(intent.lines, signal);
        return;
      case 'answer_set':
        if (!(await this.resume({ isSet: intent.isSet }, signal))) this.say('먼저 메뉴를 말씀해 주시겠어요?');
        return;
      case 'answer_sub':
        if (!(await this.resume(intent.kind === 'drink' ? { drinkId: intent.id } : { sideId: intent.id }, signal))) this.say('먼저 메뉴를 말씀해 주시겠어요?');
        return;
      case 'replace_item': {
        const prev = this.ctx.pending?.target ?? this.inflight ?? (v.draft ? { itemId: v.draft.itemId, isSet: v.draft.isSet ?? undefined, quantity: v.draft.quantity } : undefined);
        const item = findItem(v.menu, intent.itemId);
        const carry = (p?: LineTarget): LineTarget => ({
          itemId: intent.itemId,
          isSet: intent.isSet ?? (item?.setAvailable ? p?.isSet : false),
          drinkId: p?.drinkId,
          sideId: p?.sideId,
          quantity: intent.quantity ?? p?.quantity ?? 1,
        });
        if (prev) {
          const rest = this.ctx.pending?.rest ?? [];
          this.ctx.pending = undefined;
          this.say(`네, ${item?.name ?? ''}(으)로 바꿔 드릴게요.`);
          await this.addLines([carry(prev), ...rest], signal, false);
          return;
        }
        const line = this.lastLine();
        if (line && this.ctx.lastLineId === line.lineId) {
          this.say(`네, ${this.name(line.itemId)} 대신 ${item?.name ?? ''}(으)로 바꿔 드릴게요.`);
          const removed = await run('remove_from_cart', { lineId: line.lineId });
          if (!removed.success) return this.fail(removed);
          await this.addLines([carry({ itemId: line.itemId, isSet: line.isSet, drinkId: line.drinkId, sideId: line.sideId, quantity: line.quantity })], signal, false);
          return;
        }
        await this.addLines([carry()], signal);
        return;
      }
      case 'change_sub': {
        const patch = intent.kind === 'drink' ? { drinkId: intent.toId } : { sideId: intent.toId };
        if (this.ctx.pending || v.draft) {
          this.say(`네, ${this.name(intent.toId)}(으)로 할게요.`);
          const reached = v.draft && (v.draft[intent.kind === 'drink' ? 'drinkId' : 'sideId'] != null);
          if (reached) {
            const r = await run('select_option', { kind: intent.kind, id: intent.toId });
            if (!r.success) return this.fail(r);
          }
          await this.resume(patch, signal);
          return;
        }
        const key = intent.kind === 'drink' ? 'drinkId' : 'sideId';
        const cart = v.cart.filter((l) => l.isSet);
        const line = (intent.fromId && [...cart].reverse().find((l) => l[key] === intent.fromId)) || cart.find((l) => l.lineId === this.ctx.lastLineId) || cart[cart.length - 1];
        if (!line) return this.say('바꿀 세트 메뉴가 장바구니에 없어요.');
        this.say(`네, ${this.name(intent.toId)}(으)로 바꿔 드릴게요.`);
        const r = await run('modify_cart_item', { lineId: line.lineId, isSet: null, sideId: null, drinkId: null, optionIds: null, ...patch });
        if (!r.success) return this.fail(r);
        this.say(`${this.name(intent.toId)}(으)로 바꿨어요.`);
        return;
      }
      case 'set_quantity': {
        if (this.ctx.pending) {
          this.say(`네, ${intent.quantity}개로 할게요.`);
          await this.resume({ quantity: intent.quantity }, signal);
          return;
        }
        const line = (intent.itemId && [...v.cart].reverse().find((l) => l.itemId === intent.itemId)) || this.lastLine();
        if (!line) return this.say('장바구니에 담긴 메뉴가 없어요.');
        const r = await run('update_quantity', { lineId: line.lineId, quantity: intent.quantity });
        if (!r.success) return this.fail(r);
        const now = port.view().cart.find((l) => l.lineId === line.lineId);
        this.say(`${this.name(line.itemId)} ${now?.quantity ?? intent.quantity}개로 바꿨어요.`);
        return;
      }
      case 'remove': {
        if (!intent.itemId && (v.draft || this.ctx.pending)) {
          this.ctx.pending = undefined;
          const r = await run('cancel_action', { cancelSelection: true });
          if (!r.success) return this.fail(r);
          this.say('선택하시던 메뉴를 취소했어요.');
          return;
        }
        const line = (intent.itemId && [...v.cart].reverse().find((l) => l.itemId === intent.itemId)) || this.lastLine();
        if (!line) return this.say('장바구니에 담긴 메뉴가 없어요.');
        const r = intent.one && line.quantity > 1
          ? await run('update_quantity', { lineId: line.lineId, quantity: line.quantity - 1 })
          : await run('remove_from_cart', { lineId: line.lineId });
        if (!r.success) return this.fail(r);
        this.say(intent.one && line.quantity > 1 ? `${this.name(line.itemId)} 하나 뺐어요.` : `${this.name(line.itemId)} 뺐어요.`);
        return;
      }
      case 'recommend': {
        const r = await run('recommend_items', intent.query);
        const items = (r.items as { name: string; asSet: boolean; price: number }[]) ?? [];
        if (!items.length) return this.say('조건에 맞는 메뉴를 찾지 못했어요. 조건을 조금 바꿔서 말씀해 주시겠어요?');
        this.say(`${items.slice(0, 2).map((i) => `${i.name}${i.asSet ? ' 세트' : ''}(${won(i.price)})`).join(', ')}는 어떠세요?`);
        return;
      }
      case 'ask_ingredient': {
        const r = await run('search_menu', { query: intent.ingredient });
        const items = ((r.items as { name: string; soldOut: boolean }[]) ?? []).filter((i) => !i.soldOut);
        this.say(items.length ? `${intent.ingredient}이(가) 들어간 메뉴는 ${items.slice(0, 3).map((i) => i.name).join(', ')}이(가) 있어요.` : `${intent.ingredient}이(가) 들어간 메뉴는 등록되어 있지 않아요.`);
        return;
      }
      case 'ask_details': {
        const r = await run('get_item_details', { itemId: intent.itemId });
        if (!r.success) return this.fail(r);
        const i = r.item as { name: string; price: number; ingredients: string[]; allergens: string[]; spicyLevel: number };
        this.say(`${i.name}은(는) ${won(i.price)}이에요. 재료는 ${i.ingredients.join(', ')}이고, 알레르기 유발 성분은 ${i.allergens.length ? i.allergens.join(', ') : '등록된 것이 없어요'}. 정확한 확인이 필요하시면 직원에게 문의해 주세요.`);
        return;
      }
      case 'reference_viewed': {
        const id = this.ctx.viewed[intent.index - 1];
        if (!id) return this.say('아까 보신 메뉴를 찾지 못했어요. 메뉴 이름을 말씀해 주시겠어요?');
        await this.addLines([{ itemId: id, quantity: 1 }], signal);
        return;
      }
      case 'pick_recommended': {
        const rec = this.ctx.lastRecommended[intent.index - 1];
        if (!rec) return this.say('어떤 메뉴를 말씀하시는지 다시 알려 주시겠어요?');
        await this.addLines([{ itemId: rec.itemId, isSet: rec.asSet ? true : undefined, quantity: 1 }], signal);
        return;
      }
      case 'checkout': {
        const r = await run('request_confirmation');
        if (!r.success) this.fail(r);
        return;
      }
      case 'confirm_yes': {
        const r = await run('navigate', { target: 'confirm_yes' });
        if (!r.success) return this.say('포장하시나요, 매장에서 드시나요?');
        this.say('어떤 방법으로 결제하시겠어요? 신용카드, 체크카드, 간편결제, 현금 중에서 말씀해 주세요.');
        return;
      }
      case 'pay_method': {
        const r = await run('navigate', { target: `pay:${intent.method}` });
        if (!r.success) return this.fail(r);
        return;
      }
      case 'confirm_edit': {
        const r = await run('navigate', { target: 'confirm_edit' });
        if (!r.success) return this.fail(r);
        this.say('네, 수정하실 내용을 말씀해 주세요.');
        return;
      }
      case 'stop':
        this.say('네, 멈췄어요.');
        return;
      case 'end':
        await run('end_assistance');
        return;
      default:
        this.say('죄송해요, 잘 못 알아들었어요. 메뉴 이름을 말씀해 주시겠어요?');
    }
  }
}
