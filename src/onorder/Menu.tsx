import { useLayoutEffect, useMemo, useRef } from 'react';
import { Check, ChevronLeft, ChevronRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { linePrice } from '@shared/pricing';
import { useKiosk } from '../kiosk/store';
import Food from './Food';
import './Menu.css';

type MenuProps = {
  large: boolean;
  onCancel: () => void;
  onBack: () => void;
  onOrder: () => void;
};

const won = (amount: number) => amount.toLocaleString('ko-KR') + '원';

function Catalog({ large }: Pick<MenuProps, 'large'>) {
  const { menu, categories, category, selectCategory, selectItem } = useKiosk(useShallow(s => ({
    menu: s.menu, categories: s.categories, category: s.category,
    selectCategory: s.selectCategory, selectItem: s.selectItem,
  })));
  const tabs = useMemo(() => [...categories].sort((a, b) => a.sortOrder - b.sortOrder).map(tab => {
    const preferred = tab.id === 'recommend'
      ? menu.find(item => item.recommended && item.setAvailable) ?? menu.find(item => item.recommended)
      : menu.find(item => item.category === tab.id && !item.soldOut);
    return { ...tab, photo: preferred ?? menu.find(item => item.category === tab.id) };
  }), [categories, menu]);
  const visible = menu.filter(item => category === 'recommend' ? item.recommended : item.category === category);
  return <>
    <nav className="om-categories" aria-label="메뉴 종류">
      {tabs.map(tab => (
        <button key={tab.id} data-action-id={'category-' + tab.id} aria-pressed={category === tab.id}
          aria-label={tab.name} onClick={() => selectCategory(tab.id)}>
          {tab.photo && <Food item={tab.photo} isSet={tab.id === 'recommend' && tab.photo.setAvailable} priority />}
          <span>{tab.name === '추천 메뉴' ? '추천' : tab.name}</span>
          {category === tab.id && <Check aria-hidden="true" strokeWidth={3.5} />}
        </button>
      ))}
    </nav>
    <section key={category} aria-label="메뉴 선택" className="om-catalog" data-compact={visible.length <= 6}>
      {visible.map((item, i) => (
        <button key={item.id} className="om-item" disabled={item.soldOut} data-action-id={'item-' + item.id}
          aria-label={[item.name, won(item.price), item.soldOut ? '품절' : ''].join(' ').trim()}
          onClick={() => selectItem(item.id)}>
          <Food item={item} priority={i < 6} />
          <span>{item.name}</span>
          <strong>{item.soldOut ? '품절' : won(item.price)}</strong>
        </button>
      ))}
      {!large && visible.length % 3 === 2 && <div aria-hidden="true" data-guide-home />}
      {!visible.length && <p className="om-empty">현재 주문할 수 있는 메뉴가 없습니다.</p>}
    </section>
  </>;
}

function Basket() {
  const { cart, menu, openCart, setLineQuantity, removeLine } = useKiosk(useShallow(s => ({
    cart: s.cart, menu: s.menu, openCart: s.openCart, setLineQuantity: s.setLineQuantity, removeLine: s.removeLine,
  })));
  const lines = useRef<HTMLUListElement>(null);
  const lastId = cart.at(-1)?.lineId;
  useLayoutEffect(() => {
    if (lines.current) lines.current.scrollTop = lines.current.scrollHeight;
  }, [lastId]);
  const items = useMemo(() => new Map(menu.map(item => [item.id, item])), [menu]);
  const quantity = cart.reduce((n, line) => n + line.quantity, 0);
  const total = cart.reduce((sum, line) => items.has(line.itemId) ? sum + linePrice(line, menu) : sum, 0);
  return <section className="om-basket" aria-label="장바구니">
    <div className="om-summary">
      <button data-action-id="cart-open" onClick={() => openCart()} disabled={!quantity}>
        <ShoppingCart aria-hidden="true" />장바구니 {quantity}개
        {!!quantity && <ChevronRight aria-hidden="true" />}
      </button>
      <div aria-live="polite" aria-atomic="true" data-guide-avoid>합계 <strong>{won(total)}</strong></div>
    </div>
    {quantity === 0 ? <p className="om-empty">원하는 메뉴를 눌러 담아 주세요.</p> :
      <ul className="om-lines" ref={lines}>
        {cart.map(line => {
          const item = items.get(line.itemId);
          const name = (item?.name ?? '판매 종료 메뉴') + (line.isSet ? ' 세트' : '');
          const prefix = 'cart-line-' + line.lineId;
          return <li key={line.lineId}>
            {item && <Food item={item} isSet={line.isSet} />}
            <div className="om-line-name">{name}</div>
            <div className="om-quantity">
              <button aria-label={name + ' 수량 줄이기'} data-action-id={prefix + '-minus'} disabled={line.quantity <= 1}
                onClick={() => setLineQuantity(line.lineId, line.quantity - 1)}><Minus /></button>
              <span>{line.quantity}</span>
              <button aria-label={name + ' 수량 늘리기'} data-action-id={prefix + '-plus'}
                onClick={() => setLineQuantity(line.lineId, line.quantity + 1)}><Plus /></button>
            </div>
            <button className="om-delete" data-action-id={prefix + '-remove'} aria-label={name + ' 삭제'}
              onClick={() => removeLine(line.lineId)}><Trash2 />삭제</button>
          </li>;
        })}
      </ul>}
  </section>;
}

export default function Menu({ large, onCancel, onBack, onOrder }: MenuProps) {
  const empty = useKiosk(s => s.cart.length === 0);
  return <div className="on-menu" data-large={large}>
    <Catalog large={large} />
    <Basket />
    <footer className="om-actions">
      <button data-action-id="nav-back" onClick={onBack}><ChevronLeft aria-hidden="true" />이전</button>
      <button data-action-id="order-cancel" onClick={onCancel}>주문 취소</button>
      <button data-action-id="order-button" onClick={onOrder} disabled={empty}>주문하기</button>
    </footer>
  </div>;
}
