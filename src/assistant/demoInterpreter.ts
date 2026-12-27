// 데모 모드 전용 규칙 기반 해석기. 실제 AI가 아니며, API key가 없을 때 동일한 tool을 시험하기 위한 용도로만 사용한다.
import type { MenuItem, Screen } from '@shared/types';
import { norm, type RecommendQuery } from './menuSearch';
import type { NeedInfo } from './orderDriver';
import type { LineTarget } from './types';

export type Intent =
  | { type: 'order'; lines: LineTarget[] }
  | { type: 'replace_item'; itemId: string; isSet?: boolean; quantity?: number }
  | { type: 'change_sub'; kind: 'drink' | 'side'; toId: string; fromId?: string }
  | { type: 'set_quantity'; quantity: number; itemId?: string }
  | { type: 'remove'; itemId?: string; one: boolean }
  | { type: 'recommend'; query: RecommendQuery }
  | { type: 'ask_ingredient'; ingredient: string }
  | { type: 'ask_details'; itemId: string }
  | { type: 'reference_viewed'; index: number }
  | { type: 'pick_recommended'; index: number }
  | { type: 'answer_set'; isSet: boolean }
  | { type: 'answer_sub'; kind: 'drink' | 'side'; id: string }
  | { type: 'dining'; mode: 'eat_in' | 'take_out' }
  | { type: 'checkout' }
  | { type: 'confirm_yes' }
  | { type: 'pay_method'; method: 'card' | 'check' | 'easy' | 'cash' }
  | { type: 'confirm_edit' }
  | { type: 'stop' }
  | { type: 'end' }
  | { type: 'unknown' };

export interface ParseContext {
  screen: Screen;
  hasDraft: boolean;
  pendingNeed?: NeedInfo;
  hasRecommendation?: boolean;
}

const SYNONYMS: Record<string, string[]> = {
  콜라: ['콜라'],
  사이다: ['사이다'],
  감자튀김: ['감자튀김', '후렌치', '프렌치'],
  감튀: ['감자튀김', '후렌치', '프렌치'],
  커피: ['아메리카노', '커피'],
};

function buildKeys(menu: MenuItem[]): [string, MenuItem][] {
  const keys = new Map<string, MenuItem>();
  for (const m of menu) keys.set(norm(m.name), m);
  // '불고기'처럼 '버거'를 생략한 이름은, 해당하는 메뉴가 하나뿐일 때에만 인정한다.
  for (const m of menu) {
    const n = norm(m.name);
    if (n.endsWith('버거') && n.length > 4) {
      const stem = n.slice(0, -2);
      if (!keys.has(stem) && menu.filter((x) => norm(x.name).includes(stem)).length === 1) keys.set(stem, m);
    }
  }
  for (const [key, words] of Object.entries(SYNONYMS)) {
    if (keys.has(key)) continue;
    const cands = menu.filter((m) => words.some((w) => norm(m.name).includes(w))).sort((a, b) => a.name.length - b.name.length);
    if (cands[0]) keys.set(key, cands[0]);
  }
  return [...keys.entries()].sort((a, b) => b[0].length - a[0].length);
}

type Token =
  | { t: 'item'; item: MenuItem }
  | { t: 'set' }
  | { t: 'single' }
  | { t: 'qty'; n: number }
  | { t: 'break' };

const NUM_WORDS: [RegExp, number][] = [
  [/^(하나|한개|한잔|한(?=세트))/, 1],
  [/^(둘|두개|두잔|두(?=세트))/, 2],
  [/^(셋|세개|세잔)/, 3],
  [/^(넷|네개|네잔)/, 4],
  [/^(다섯개|다섯잔|다섯)/, 5],
];

function tokenize(text: string, keys: [string, MenuItem][]): Token[] {
  const tokens: Token[] = [];
  for (const sentence of text.split(/[.?!\n]+/)) {
    const c = norm(sentence);
    let i = 0;
    while (i < c.length) {
      const rest = c.slice(i);
      const hit = keys.find(([k]) => rest.startsWith(k));
      if (hit) {
        const after = rest.slice(hit[0].length);
        const dflt = after.match(/^(은|는|도)?(둘다|모두|전부|다)?기본(으로)?/);
        if (dflt && (hit[1].category === 'side' || hit[1].category === 'drink')) {
          i += hit[0].length + dflt[0].length; // "감자튀김은 둘 다 기본으로": 기본 구성을 그대로 사용한다는 뜻이므로 별도의 주문으로 보지 않는다.
          continue;
        }
        tokens.push({ t: 'item', item: hit[1] });
        i += hit[0].length;
        continue;
      }
      if (rest.startsWith('세트')) {
        tokens.push({ t: 'set' });
        i += 2;
        continue;
      }
      if (rest.startsWith('단품')) {
        tokens.push({ t: 'single' });
        i += 2;
        continue;
      }
      const digits = rest.match(/^(\d+)(개|잔)/);
      if (digits) {
        tokens.push({ t: 'qty', n: Number(digits[1]) });
        i += digits[0].length;
        continue;
      }
      const word = NUM_WORDS.find(([re]) => re.test(rest));
      if (word) {
        tokens.push({ t: 'qty', n: word[1] });
        i += rest.match(word[0])![0].length;
        continue;
      }
      i++;
    }
    tokens.push({ t: 'break' });
  }
  return tokens;
}

const isSub = (m: MenuItem) => m.category === 'side' || m.category === 'drink';

// 복합 주문을 구조화된 주문 항목으로 분해한다. 옵션이 다른 같은 메뉴는 별도의 항목으로 만든다.
export function parseOrderLines(text: string, menu: MenuItem[]): LineTarget[] {
  const tokens = tokenize(text, buildKeys(menu));
  const lines: LineTarget[] = [];
  const dist: { qty: number; drinkId: string }[] = [];
  let current: LineTarget | null = null;
  let pendingQty: number | null = null;
  for (const tok of tokens) {
    if (tok.t === 'break') {
      current = null;
      pendingQty = null;
    } else if (tok.t === 'item') {
      const m = tok.item;
      if (!current && pendingQty != null && m.category === 'drink' && lines.some((l) => l.isSet)) {
        dist.push({ qty: pendingQty, drinkId: m.id }); // "하나는 콜라, 하나는 사이다"
        pendingQty = null;
      } else if (current && current.isSet && isSub(m) && !(m.category === 'drink' ? current.drinkId : current.sideId)) {
        if (m.category === 'drink') current.drinkId = m.id;
        else current.sideId = m.id;
      } else {
        current = { itemId: m.id, optionIds: [] };
        lines.push(current);
      }
    } else if (tok.t === 'set') {
      if (current && !isSub(menu.find((m) => m.id === current!.itemId)!)) current.isSet = true;
    } else if (tok.t === 'single') {
      if (current) current.isSet = false;
    } else if (tok.t === 'qty') {
      if (current) {
        if (current.quantity == null) current.quantity = tok.n;
      } else pendingQty = tok.n;
    }
  }
  // 음료 배분: 세트 2개 중 하나는 콜라, 하나는 사이다
  for (const d of dist) {
    const idx = lines.findIndex((l) => l.isSet && !l.drinkId && (l.quantity ?? 1) >= d.qty);
    if (idx < 0) continue;
    const base = lines[idx];
    const remain = (base.quantity ?? 1) - d.qty;
    const split: LineTarget = { ...base, optionIds: [...(base.optionIds ?? [])], quantity: d.qty, drinkId: d.drinkId };
    if (remain > 0) {
      base.quantity = remain;
      lines.splice(idx, 0, split);
    } else lines[idx] = split;
  }
  for (const l of lines) {
    const m = menu.find((x) => x.id === l.itemId)!;
    if (!m.setAvailable) l.isSet = false;
    if (l.quantity == null) l.quantity = 1;
  }
  return lines;
}

function parseBudget(c: string): number | undefined {
  let m = c.match(/(\d+)만(\d)천원/);
  if (m) return Number(m[1]) * 10000 + Number(m[2]) * 1000;
  m = c.match(/(\d+)만원/);
  if (m) return Number(m[1]) * 10000;
  if (/만오천원/.test(c)) return 15000;
  if (/이만원/.test(c)) return 20000;
  if (/만원/.test(c)) return 10000;
  m = c.match(/(\d+)천원/);
  if (m) return Number(m[1]) * 1000;
  if (/오천원/.test(c)) return 5000;
  m = c.match(/(\d{4,6})원/);
  if (m) return Number(m[1]);
  return undefined;
}

function parsePeople(c: string): number | undefined {
  const m = c.match(/(\d+|두|둘|세|셋|네|넷)(명|사람)/);
  if (!m) return undefined;
  return ({ 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4 } as Record<string, number>)[m[1]] ?? Number(m[1]);
}

function ordinal(c: string): number {
  if (/(두번째|둘째|2번째)/.test(c)) return 2;
  if (/(세번째|셋째|3번째)/.test(c)) return 3;
  return 1;
}

export function parseUtterance(text: string, menu: MenuItem[], ctx: ParseContext): Intent[] {
  const c = norm(text);
  if (!c) return [{ type: 'unknown' }];
  const keys = buildKeys(menu);
  const tokens = tokenize(text, keys);
  const items = tokens.filter((t): t is Extract<Token, { t: 'item' }> => t.t === 'item').map((t) => t.item);
  const qty = tokens.find((t): t is Extract<Token, { t: 'qty' }> => t.t === 'qty')?.n;
  const hasSet = tokens.some((t) => t.t === 'set');
  const hasSingle = tokens.some((t) => t.t === 'single');
  const out: Intent[] = [];

  if (/^(그만|멈춰|멈추|잠깐|잠시만|스톱)/.test(c)) return [{ type: 'stop' }];
  if (/(도움종료|도움그만|혼자할게|혼자하겠|혼자할래|도움필요없|안도와줘도)/.test(c)) return [{ type: 'end' }];

  if (ctx.screen === 'payMethod' && items.length === 0) {
    const method = /현금/.test(c) ? 'cash' : /체크/.test(c) ? 'check' : /(간편|페이|휴대폰|핸드폰)/.test(c) ? 'easy' : /(카드|신용)/.test(c) ? 'card' : null;
    if (method) return [{ type: 'pay_method', method }];
  }

  if (ctx.screen === 'confirm' && items.length === 0) {
    if (/(포장|가져갈|가지고갈|싸가)/.test(c)) return [{ type: 'dining', mode: 'take_out' }];
    if (/(매장|먹고갈|먹고가|여기서)/.test(c)) return [{ type: 'dining', mode: 'eat_in' }];
    if (/(아니|아뇨|수정|바꿀|틀렸|틀려)/.test(c)) return [{ type: 'confirm_edit' }];
    if (/(네|예|맞아|맞습니다|맞아요|응|좋아)/.test(c)) return [{ type: 'confirm_yes' }];
  }

  if (ctx.screen === 'confirm' || ctx.pendingNeed === 'dining_mode') {
    if (/(포장|가져갈|가지고갈|싸가)/.test(c)) out.push({ type: 'dining', mode: 'take_out' });
    else if (/(매장|먹고갈|먹고가|여기서)/.test(c)) out.push({ type: 'dining', mode: 'eat_in' });
    if (out.length && items.length === 0) return out;
  }

  if (/(빼줘|빼주|빼고|빼요|뺄게|취소|삭제|지워)/.test(c)) {
    return [...out, { type: 'remove', itemId: items[0]?.id, one: /(하나|한개|1개)만?(빼|취소|삭제)/.test(c) }];
  }

  const correcting = /(말고|바꿔|바꾸|변경|대신)/.test(c) || /^(아니|아뇨)/.test(c);
  if (correcting) {
    const to = items[items.length - 1];
    if (to && isSub(to) && (items.length > 1 || /(말고|바꿔|바꾸|변경|대신)/.test(c))) {
      return [...out, { type: 'change_sub', kind: to.category as 'drink' | 'side', toId: to.id, fromId: items.length > 1 ? items[0].id : undefined }];
    }
    if (to) return [...out, { type: 'replace_item', itemId: to.id, isSet: hasSet ? true : hasSingle ? false : undefined, quantity: qty }];
    if (qty != null) return [...out, { type: 'set_quantity', quantity: qty }];
    if (hasSet || hasSingle) return [...out, { type: 'answer_set', isSet: hasSet }];
    return [...out, { type: 'stop' }];
  }

  const constraint = /(안매운|안맵|맵지않|순한|부드러|이가안좋|원안|원이하|원으로|배부르|든든|명이서|명이먹|사람이먹)/.test(c);
  if (/(추천|뭐가좋|뭐먹|골라줘|골라주)/.test(c) || (constraint && items.length === 0)) {
    const ingredient = ['소고기', '닭고기', '치킨', '새우', '치즈', '불고기'].find((w) => c.includes(w));
    return [...out, {
      type: 'recommend',
      query: {
        maxPrice: parseBudget(c),
        notSpicy: /(안매운|안맵|맵지않|순한)/.test(c) || undefined,
        soft: /(부드러|이가안좋|씹기)/.test(c) || undefined,
        filling: /(배부르|든든|푸짐)/.test(c) || undefined,
        people: parsePeople(c),
        ingredient,
      },
    }];
  }

  if (/(들어간|들어있|들어가는|들어갔)/.test(c) && items.length === 0) {
    const words = [...new Set(menu.flatMap((m) => m.ingredients.map(norm)))].sort((a, b) => b.length - a.length);
    const hit = words.find((w) => c.includes(w)) ?? ['소고기', '닭고기', '돼지고기', '새우', '치즈', '계란', '우유'].find((w) => c.includes(w));
    if (hit) return [...out, { type: 'ask_ingredient', ingredient: hit }];
  }

  if (items.length === 1 && /(알레르기|알러지|재료|뭐가들어|매워|맵나|매운가|얼마|가격)/.test(c)) {
    return [...out, { type: 'ask_details', itemId: items[0].id }];
  }

  if (items.length === 0 && /(아까|전에|방금).*(봤던|본거|본것|보던|봤는)/.test(c)) return [...out, { type: 'reference_viewed', index: ordinal(c) }];
  if (items.length === 0 && ctx.hasRecommendation && /(그걸로|그거로|그거주|그것으로|번째|그걸주|추천해준|그렇게)/.test(c)) {
    return [...out, { type: 'pick_recommended', index: ordinal(c) }];
  }

  // 화면이 묻고 있는 내용에 대한 답변
  const answering = ctx.hasDraft || ctx.pendingNeed != null;
  if (answering && items.length === 0 && (hasSet || hasSingle)) return [...out, { type: 'answer_set', isSet: hasSet }];
  if (answering && items.length === 1 && isSub(items[0]) && !hasSet && (ctx.pendingNeed === 'drink' || ctx.screen === 'drink' || ctx.screen === 'side')) {
    return [...out, { type: 'answer_sub', kind: items[0].category as 'drink' | 'side', id: items[0].id }];
  }

  const lines = parseOrderLines(text, menu);
  if (lines.length) return [...out, { type: 'order', lines }];

  if (/(주문할게|주문해줘|주문하기|주문해주|결제|계산|이게다|이게전부|그게다|다골랐|다됐|끝이야|끝이에요)/.test(c)) return [...out, { type: 'checkout' }];
  if (out.length) return out;
  return [{ type: 'unknown' }];
}
