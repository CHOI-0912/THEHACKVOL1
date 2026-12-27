import { Check, Minus, Plus, ShoppingBag, ShoppingCart, Utensils } from 'lucide-react';
import type { MenuItem } from '@shared/types';
import { cartTotal, unitPrice } from '@shared/pricing';
import { useKiosk } from '../store';
import { CartRow, Guide, MenuImage, useScale, won } from '../ui';

export function StartScreen() {
  const settings = useKiosk((s) => s.settings);
  const menu = useKiosk((s) => s.menu);
  const start = useKiosk((s) => s.start);
  const { big, sz } = useScale();
  const hero = menu.find((m) => m.id === 'double-beef-burger') ?? menu.find((m) => m.recommended) ?? menu[0];
  return (
    <div className="flex h-full flex-col bg-brand-red text-white">
      <div className="px-16 pt-24 text-center">
        <div className="inline-block rounded-3xl bg-brand-yellow px-12 py-5 font-black tracking-tight text-brand-red" style={{ fontSize: 96 }}>
          {settings.logoText}
        </div>
        <div className="mt-6 font-semibold opacity-90" style={{ fontSize: 36 }}>
          {settings.storeName}
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center px-16">
        {hero && <MenuImage item={hero} className="h-[640px] w-[640px] rounded-full border-[14px] border-brand-yellow shadow-2xl" />}
      </div>
      <div className="px-16 text-center font-extrabold" style={{ fontSize: sz(60) }}>
        어디에서 드시겠어요?
      </div>
      <div className="grid grid-cols-2 gap-10 px-16 pb-16 pt-10">
        <button
          data-action-id="mode-eatIn"
          onClick={() => start('eatIn')}
          className={`flex flex-col items-center justify-center gap-6 rounded-[40px] bg-white py-16 text-brand-dark shadow-xl ${big ? 'kiosk-focus' : ''}`}
        >
          <Utensils size={110} className="text-brand-red" />
          <span className="font-extrabold" style={{ fontSize: sz(54) }}>
            매장에서 먹기
          </span>
        </button>
        <button
          data-action-id="mode-takeOut"
          onClick={() => start('takeOut')}
          className={`flex flex-col items-center justify-center gap-6 rounded-[40px] bg-white py-16 text-brand-dark shadow-xl ${big ? 'kiosk-focus' : ''}`}
        >
          <ShoppingBag size={110} className="text-brand-red" />
          <span className="font-extrabold" style={{ fontSize: sz(54) }}>
            포장하기
          </span>
          {big && (
            <span className="font-semibold text-gray-600" style={{ fontSize: sz(28) }}>
              (가지고 가기)
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

function SpicyBadge({ level }: { level: number }) {
  if (!level) return null;
  return (
    <span className="rounded-full bg-red-100 px-3 py-1 font-bold text-red-700" style={{ fontSize: 20 }}>
      {['', '약간 매움', '매움', '아주 매움'][level]}
    </span>
  );
}

function MenuCard({ item }: { item: MenuItem }) {
  const selectItem = useKiosk((s) => s.selectItem);
  const { big, sz } = useScale();
  return (
    <button
      data-action-id={`item-${item.id}`}
      aria-disabled={item.soldOut}
      onClick={() => selectItem(item.id)}
      className={`relative flex flex-col overflow-hidden rounded-3xl border-4 bg-white text-left shadow-md ${
        big ? 'border-brand-dark' : 'border-transparent'
      }`}
    >
      <MenuImage item={item} className={`w-full ${big ? 'h-[330px]' : 'h-[250px]'}`} />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="font-extrabold leading-tight text-brand-dark" style={{ fontSize: sz(34), wordBreak: 'keep-all' }}>
          {item.name}
        </div>
        <div className={big ? 'font-medium text-black' : 'text-gray-500'} style={{ fontSize: sz(22), wordBreak: 'keep-all' }}>
          {big ? item.easyDescription ?? item.description : item.description}
        </div>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-black text-brand-red" style={{ fontSize: sz(40) }}>
            {won(item.price)}
          </span>
          <SpicyBadge level={item.spicyLevel} />
        </div>
      </div>
      {item.soldOut && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60">
          <span className="rounded-2xl bg-white px-8 py-3 font-black text-brand-dark" style={{ fontSize: sz(44) }}>
            품절
          </span>
        </div>
      )}
    </button>
  );
}

export function MenuScreen() {
  const s = useKiosk();
  const { big, sz } = useScale();
  const items = s.menu.filter((m) => (s.category === 'recommend' ? m.recommended : m.category === s.category));
  const total = cartTotal(s.cart, s.menu);
  const count = s.cart.reduce((n, line) => n + line.quantity, 0);
  const newItem = s.menu.find((m) => m.tags?.includes('new') && !m.soldOut);
  return (
    <div className="flex h-full flex-col bg-gray-100">
      {/* 카테고리 */}
      <div className="grid grid-cols-6 gap-2 bg-white px-4 pt-4">
        {s.categories.map((c) => {
          const active = c.id === s.category;
          return (
            <button
              key={c.id}
              data-action-id={`category-${c.id}`}
              onClick={() => s.selectCategory(c.id)}
              className={`rounded-t-3xl font-extrabold ${active ? 'bg-brand-red text-white' : 'bg-gray-100 text-brand-dark'}`}
              style={{ fontSize: sz(30), height: sz(110), wordBreak: 'keep-all' }}
            >
              {c.name}
            </button>
          );
        })}
      </div>
      <div className="h-3 bg-brand-red" />

      {/* 광고 배너: 도움 모드에서는 표시하지 않는다 */}
      {!big && newItem && s.category === 'recommend' && (
        <div className="mx-8 mt-6 flex items-center justify-between rounded-3xl bg-brand-yellow px-10 py-6">
          <div>
            <div className="font-bold text-brand-red" style={{ fontSize: 26 }}>
              NEW
            </div>
            <div className="font-black text-brand-dark" style={{ fontSize: 40 }}>
              {newItem.name} 출시
            </div>
          </div>
          <MenuImage item={newItem} className="h-[120px] w-[120px] rounded-2xl" />
        </div>
      )}

      {/* 메뉴 목록 */}
      <div className="kiosk-scroll min-h-0 flex-1 overflow-y-auto px-8 py-6" data-scroll-area="menu">
        <div className={`grid gap-6 ${big ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {items.map((item) => (
            <MenuCard key={item.id} item={item} />
          ))}
        </div>
        {items.length === 0 && (
          <div className="py-24 text-center text-gray-500" style={{ fontSize: sz(34) }}>
            이 카테고리에는 메뉴가 없습니다.
          </div>
        )}
      </div>

      {/* 장바구니 */}
      <div className="border-t-4 border-brand-red bg-white px-8 pb-6 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 font-extrabold text-brand-dark" style={{ fontSize: sz(32) }}>
            <ShoppingCart size={sz(40)} /> 장바구니 {count}개
          </div>
          <button
            data-action-id="cart-open"
            onClick={() => s.openCart()}
            className="rounded-2xl border-4 border-gray-300 px-6 py-2 font-bold text-brand-dark"
            style={{ fontSize: sz(26) }}
          >
            장바구니 크게 보기
          </button>
        </div>
        <div className="kiosk-scroll overflow-y-auto" style={{ maxHeight: big ? 250 : 220, minHeight: 100 }}>
          {s.cart.length === 0 ? (
            <div className="py-8 text-center text-gray-400" style={{ fontSize: sz(28) }}>
              메뉴를 누르면 여기에 담깁니다.
            </div>
          ) : (
            s.cart.map((line) => <CartRow key={line.lineId} line={line} compact />)
          )}
        </div>
        <div className="mt-4 flex items-stretch gap-6">
          <div className="flex flex-1 flex-col justify-center rounded-3xl bg-gray-100 px-8 py-3">
            <span className="font-semibold text-gray-600" style={{ fontSize: sz(24) }}>
              총 결제 금액
            </span>
            <span className="font-black text-brand-red" style={{ fontSize: sz(54) }}>
              {won(total)}
            </span>
          </div>
          <button
            data-action-id="order-button"
            onClick={() => s.requestConfirmation()}
            className={`rounded-3xl px-14 font-black text-white ${s.cart.length ? 'bg-brand-red' : 'bg-gray-300'} ${
              big && s.cart.length ? 'kiosk-focus' : ''
            }`}
            style={{ fontSize: sz(48) }}
          >
            주문하기
          </button>
        </div>
      </div>
    </div>
  );
}

function DraftHeader() {
  const draft = useKiosk((s) => s.draft);
  const menu = useKiosk((s) => s.menu);
  const { sz } = useScale();
  const item = menu.find((m) => m.id === draft?.itemId);
  if (!draft || !item) return null;
  const name = (id?: string) => menu.find((m) => m.id === id)?.name;
  const chosen = [draft.isSet === true ? '세트' : draft.isSet === false ? '단품' : null, name(draft.sideId), name(draft.drinkId)].filter(Boolean);
  return (
    <div className="flex items-center gap-8 bg-white px-12 py-8">
      <MenuImage item={item} className="h-[200px] w-[200px] rounded-3xl" />
      <div>
        <div className="font-black text-brand-dark" style={{ fontSize: sz(50) }}>
          {item.name}
        </div>
        {chosen.length > 0 && (
          <div className="mt-2 font-semibold text-gray-600" style={{ fontSize: sz(30) }}>
            선택: {chosen.join(' · ')}
          </div>
        )}
      </div>
    </div>
  );
}

export function SetScreen() {
  const s = useKiosk();
  const { big, sz } = useScale();
  const item = s.menu.find((m) => m.id === s.draft?.itemId);
  if (!item) return null;
  const side = s.menu.find((m) => m.isDefaultSetSide);
  const drink = s.menu.find((m) => m.isDefaultSetDrink);
  const choices = [
    { id: 'choice-single', isSet: false, title: '단품', easy: '버거만 주문', price: item.price },
    { id: 'choice-set', isSet: true, title: '세트', easy: `버거 + ${side?.name ?? '사이드'} + ${drink?.name ?? '음료'}`, price: item.price + item.setPriceDelta },
  ];
  return (
    <div className="flex h-full flex-col bg-gray-100">
      <DraftHeader />
      <Guide sub={big ? '세트는 버거에 감자튀김과 음료가 함께 나옵니다.' : undefined}>단품과 세트 중에서 골라 주세요</Guide>
      <div className="grid flex-1 grid-cols-2 content-center gap-10 px-12">
        {choices.map((c) => (
          <button
            key={c.id}
            data-action-id={c.id}
            onClick={() => s.chooseSet(c.isSet)}
            className={`flex flex-col items-center gap-6 rounded-[40px] border-4 bg-white px-8 py-20 shadow-lg ${
              s.draft?.isSet === c.isSet ? 'border-brand-red' : 'border-transparent'
            } ${big ? 'kiosk-focus' : ''}`}
          >
            <span className="font-black text-brand-dark" style={{ fontSize: sz(72) }}>
              {c.title}
            </span>
            <span className="text-center font-semibold text-gray-600" style={{ fontSize: sz(30), wordBreak: 'keep-all' }}>
              {c.easy}
            </span>
            <span className="font-black text-brand-red" style={{ fontSize: sz(56) }}>
              {won(c.price)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function PickScreen({ kind }: { kind: 'side' | 'drink' }) {
  const s = useKiosk();
  const { big, sz } = useScale();
  const items = s.menu.filter((m) => m.category === kind);
  const selected = kind === 'side' ? s.draft?.sideId : s.draft?.drinkId;
  const pick = kind === 'side' ? s.selectSide : s.selectDrink;
  return (
    <div className="flex h-full flex-col bg-gray-100">
      <DraftHeader />
      <Guide sub={kind === 'side' ? (big ? '사이드는 버거와 함께 먹는 곁들임 음식입니다.' : undefined) : undefined}>
        {kind === 'side' ? '사이드를 골라 주세요' : '음료를 골라 주세요'}
      </Guide>
      <div className="kiosk-scroll min-h-0 flex-1 overflow-y-auto px-8 py-6">
        <div className={`grid gap-6 ${big ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {items.map((item) => (
            <button
              key={item.id}
              data-action-id={`${kind}-${item.id}`}
              aria-disabled={item.soldOut}
              onClick={() => pick(item.id)}
              className={`relative flex flex-col overflow-hidden rounded-3xl border-4 bg-white text-left shadow-md ${
                selected === item.id ? 'border-brand-red' : big ? 'border-brand-dark' : 'border-transparent'
              }`}
            >
              <MenuImage item={item} className={`w-full ${big ? 'h-[300px]' : 'h-[220px]'}`} />
              <div className="p-5">
                <div className="font-extrabold text-brand-dark" style={{ fontSize: sz(34), wordBreak: 'keep-all' }}>
                  {item.name}
                </div>
                {big && item.easyDescription && (
                  <div className="font-medium text-black" style={{ fontSize: sz(22) }}>
                    {item.easyDescription}
                  </div>
                )}
                <div className="font-black text-brand-red" style={{ fontSize: sz(32) }}>
                  {item.setUpcharge ? `+${won(item.setUpcharge)}` : '추가 금액 없음'}
                </div>
              </div>
              {item.soldOut && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                  <span className="rounded-2xl bg-white px-8 py-3 font-black" style={{ fontSize: sz(44) }}>
                    품절
                  </span>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export const SideScreen = () => <PickScreen kind="side" />;
export const DrinkScreen = () => <PickScreen kind="drink" />;

export function OptionsScreen() {
  const s = useKiosk();
  const { big, sz } = useScale();
  const draft = s.draft;
  const item = s.menu.find((m) => m.id === draft?.itemId);
  if (!draft || !item) return null;
  const price = unitPrice({ ...draft, isSet: draft.isSet === true }, s.menu) * draft.quantity;
  const qtyBtn = sz(100);
  return (
    <div className="flex h-full flex-col bg-gray-100">
      <DraftHeader />
      <Guide sub="필요한 것만 누르세요. 없으면 바로 아래의 담기 버튼을 누르시면 됩니다.">추가 옵션을 골라 주세요</Guide>
      <div className="kiosk-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-12 py-8">
        {item.options.map((o) => {
          const on = draft.optionIds.includes(o.id);
          return (
            <button
              key={o.id}
              data-action-id={`option-${o.id}`}
              aria-pressed={on}
              onClick={() => s.toggleOption(o.id)}
              className={`flex w-full items-center gap-6 rounded-3xl border-4 bg-white px-10 text-left shadow ${on ? 'border-brand-red' : 'border-gray-200'}`}
              style={{ height: sz(120) }}
            >
              <span
                className={`flex items-center justify-center rounded-xl border-4 ${on ? 'border-brand-red bg-brand-red text-white' : 'border-gray-400 bg-white text-white'}`}
                style={{ width: sz(60), height: sz(60) }}
              >
                <Check size={sz(42)} strokeWidth={4} />
              </span>
              <span className="flex-1 font-extrabold text-brand-dark" style={{ fontSize: sz(40) }}>
                {o.name}
              </span>
              <span className="font-bold text-brand-red" style={{ fontSize: sz(34) }}>
                {o.priceDelta ? `+${won(o.priceDelta)}` : '무료'}
              </span>
            </button>
          );
        })}
      </div>
      <div className="border-t-4 border-brand-red bg-white px-12 py-8">
        <div className="flex items-center justify-between">
          <span className="font-extrabold text-brand-dark" style={{ fontSize: sz(40) }}>
            수량
          </span>
          <div className="flex items-center gap-6">
            <button
              data-action-id="draft-qty-minus"
              aria-label="수량 줄이기"
              onClick={() => s.setDraftQuantity(draft.quantity - 1)}
              className="flex items-center justify-center rounded-full border-4 border-gray-300 bg-white"
              style={{ width: qtyBtn, height: qtyBtn }}
            >
              <Minus size={qtyBtn * 0.5} strokeWidth={3} />
            </button>
            <span className="text-center font-black" style={{ fontSize: sz(64), minWidth: 90 }}>
              {draft.quantity}
            </span>
            <button
              data-action-id="draft-qty-plus"
              aria-label="수량 늘리기"
              onClick={() => s.setDraftQuantity(draft.quantity + 1)}
              className="flex items-center justify-center rounded-full border-4 border-brand-red bg-white text-brand-red"
              style={{ width: qtyBtn, height: qtyBtn }}
            >
              <Plus size={qtyBtn * 0.5} strokeWidth={3} />
            </button>
          </div>
        </div>
        <button
          data-action-id="options-done"
          onClick={() => s.finishOptions()}
          className={`mt-8 w-full rounded-3xl bg-brand-red font-black text-white ${big ? 'kiosk-focus' : ''}`}
          style={{ fontSize: sz(48), height: sz(130) }}
        >
          {won(price)} 장바구니에 담기
        </button>
      </div>
    </div>
  );
}

export function CartScreen() {
  const s = useKiosk();
  const { big, sz } = useScale();
  const total = cartTotal(s.cart, s.menu);
  return (
    <div className="flex h-full flex-col bg-gray-100">
      <Guide sub="수량을 바꾸거나 삭제할 수 있습니다.">장바구니</Guide>
      <div className="kiosk-scroll min-h-0 flex-1 overflow-y-auto bg-white px-12">
        {s.cart.length === 0 ? (
          <div className="py-32 text-center text-gray-400" style={{ fontSize: sz(36) }}>
            장바구니가 비어 있습니다.
          </div>
        ) : (
          s.cart.map((line) => <CartRow key={line.lineId} line={line} />)
        )}
      </div>
      <div className="border-t-4 border-brand-red bg-white px-12 py-8">
        <div className="flex items-end justify-between">
          <span className="font-bold text-gray-600" style={{ fontSize: sz(34) }}>
            총 결제 금액
          </span>
          <span className="font-black text-brand-red" style={{ fontSize: sz(72) }}>
            {won(total)}
          </span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-6">
          <button
            data-action-id="category-recommend"
            onClick={() => s.selectCategory('recommend')}
            className="rounded-3xl border-4 border-gray-300 bg-white font-extrabold text-brand-dark"
            style={{ fontSize: sz(40), height: sz(130) }}
          >
            메뉴 더 담기
          </button>
          <button
            data-action-id="order-button"
            onClick={() => s.requestConfirmation()}
            className={`rounded-3xl font-black text-white ${s.cart.length ? 'bg-brand-red' : 'bg-gray-300'} ${big && s.cart.length ? 'kiosk-focus' : ''}`}
            style={{ fontSize: sz(48), height: sz(130) }}
          >
            주문하기
          </button>
        </div>
      </div>
    </div>
  );
}
