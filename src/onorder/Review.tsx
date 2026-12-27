import { Check, ChevronLeft, ChevronRight, Minus, Plus, Trash2 } from 'lucide-react';
import { cartTotal, linePrice } from '@shared/pricing';
import type { PayMethod } from '@shared/types';
import { useKiosk } from '../kiosk/store';
import Food from './Food';
import './Review.css';

type ReviewProps = {
  large: boolean;
  onCancel: () => void;
  onBack: () => void;
  onConfirm: () => void;
  onPay: (method: PayMethod) => void;
  onHome: () => void;
};

const methods = [
  ['card', '신용카드'],
  ['check', '체크카드'],
  ['easy', '간편결제'],
  ['cash', '현금 (카운터에서 결제)'],
] as const;
const won = (amount: number) => amount.toLocaleString('ko-KR') + '원';

function PaymentIcon({ method }: { method: PayMethod }) {
  return (
    <svg viewBox="0 0 112 100" aria-hidden="true" stroke="#202020" strokeWidth="4" strokeLinejoin="round">
      {method === 'cash' ? (
        <>
          <rect x="7" y="24" width="98" height="52" rx="6" fill="#ffc928" />
          <circle cx="56" cy="50" r="15" fill="white" />
          <path d="M20 36v28m72-28v28" strokeLinecap="round" />
        </>
      ) : method === 'easy' ? (
        <>
          <rect x="24" y="5" width="53" height="90" rx="9" fill="white" />
          <path d="M42 14h17M45 86h11" strokeLinecap="round" />
          <rect x="38" y="29" width="60" height="42" rx="6" fill="#ffc928" />
          <path d="M49 39v22m9-22v22m6-22v22m14-22v22m8-22v22" />
        </>
      ) : (
        <>
          <rect x="7" y="18" width="98" height="64" rx="9" fill={method === 'card' ? '#ffc928' : '#d92323'} />
          {method === 'card' ? (
            <>
              <rect x="20" y="33" width="21" height="16" rx="4" fill="white" />
              <path d="M20 66h40" strokeLinecap="round" />
              <circle cx="85" cy="61" r="10" fill="#d92323" />
            </>
          ) : (
            <>
              <path d="M9 38h94" strokeWidth="12" />
              <path d="M22 64h34" stroke="white" strokeLinecap="round" />
              <circle cx="86" cy="67" r="19" fill="white" />
              <path d="m76 67 7 7 13-14" fill="none" strokeLinecap="round" />
            </>
          )}
        </>
      )}
    </svg>
  );
}

export default function Review({ large, onCancel, onBack, onConfirm, onPay, onHome }: ReviewProps) {
  const screen = useKiosk(s => s.screen);
  const cart = useKiosk(s => s.cart);
  const menu = useKiosk(s => s.menu);
  const orderNumber = useKiosk(s => s.orderNumber);
  const payMethod = useKiosk(s => s.payMethod);
  const diningMode = useKiosk(s => s.diningMode);
  const diningChosen = useKiosk(s => s.diningChosen);
  const edit = screen === 'cart';
  const paying = screen === 'payMethod';
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const available = cart.every(line => menu.some(item => item.id === line.itemId));

  if (screen === 'done') {
    return (
      <section className="on-review on-receipt" data-large={large} aria-live="polite">
        <div className="on-receipt-content">
          <Check aria-hidden="true" strokeWidth={3} />
          <h1>{payMethod === 'cash' ? '주문이 접수되었습니다' : '주문이 완료되었습니다'}</h1>
          <div className="on-receipt-number" data-guide-avoid>
            주문번호
            <strong>{orderNumber ?? '—'}</strong>
          </div>
          {payMethod === 'cash' ? <b>카운터에서 현금으로 결제해 주세요.</b> : payMethod && payMethod !== 'easy' && <b>카드를 꼭 챙겨 주세요.</b>}
          <p>번호가 뜨면 음식을 받아 주세요.</p>
        </div>
        <button className="on-review-primary" data-action-id="done-home" onClick={onHome}>처음으로</button>
      </section>
    );
  }

  return (
    <section className="on-review" data-large={large} aria-labelledby="on-review-title">
      <h1 id="on-review-title">
        {paying ? '어떻게 결제하시겠어요?' : edit ? '장바구니' : '주문 내용을 확인해 주세요'}
      </h1>
      {paying ? (
        <div className="on-review-methods">
          {methods.map(([id, name]) => (
            <button key={id} data-action-id={'pay-' + id} onClick={() => onPay(id)} disabled={!count || !available}>
              <PaymentIcon method={id} />
              {name}
              <ChevronRight aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : (
        <ul className="on-review-lines" key={screen} aria-label="주문 메뉴">
          {!count && <li className="on-review-empty">아직 담은 메뉴가 없어요.</li>}
          {cart.map(line => {
            const item = menu.find(m => m.id === line.itemId);
            const id = 'cart-line-' + line.lineId + '-';
            const name = item ? item.name + (line.isSet ? ' 세트' : '') : '주문할 수 없는 메뉴';
            const details = [
              ...(line.isSet ? [line.sideId, line.drinkId].map(key => menu.find(m => m.id === key)?.name) : []),
              ...line.optionIds.map(key => item?.options.find(o => o.id === key)?.name),
            ].filter(Boolean).join(' · ');
            return (
              <li key={line.lineId}>
                {item && <Food item={item} isSet={line.isSet} />}
                <div className="on-review-item" data-guide-avoid>
                  <h2>{name}</h2>
                  {details && <p>{details}</p>}
                  <div className="on-review-price">
                    {edit ? (
                      <div className="on-review-count">
                        <button data-action-id={id + 'minus'} aria-label={name + ' 수량 줄이기'} disabled={line.quantity <= 1}
                          onClick={() => useKiosk.getState().setLineQuantity(line.lineId, line.quantity - 1)}>
                          <Minus aria-hidden="true" />
                        </button>
                        <span>{line.quantity}개</span>
                        <button data-action-id={id + 'plus'} aria-label={name + ' 수량 늘리기'}
                          onClick={() => useKiosk.getState().setLineQuantity(line.lineId, line.quantity + 1)}>
                          <Plus aria-hidden="true" />
                        </button>
                      </div>
                    ) : <span>{line.quantity}개</span>}
                    {item && <strong>{won(linePrice(line, menu))}</strong>}
                  </div>
                </div>
                {edit && (
                  <button className="on-review-remove" data-action-id={id + 'remove'} aria-label={name + ' 삭제'}
                    onClick={() => useKiosk.getState().removeLine(line.lineId)}>
                    <Trash2 aria-hidden="true" />삭제
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="on-review-total" aria-live="polite" data-guide-avoid>
        {!edit && !paying && (
          <div className="on-review-dining" role="group" aria-label="포장 또는 매장 식사 선택">
            <b>어디에서 드시나요?</b>
            {([['takeOut', '포장하기'], ['eatIn', '매장에서 먹기']] as const).map(([mode, label]) => (
              <button key={mode} data-action-id={'mode-' + mode} aria-pressed={diningChosen && diningMode === mode}
                onClick={() => useKiosk.getState().setDiningMode(mode)}>
                {diningChosen && diningMode === mode && <Check aria-hidden="true" />}{label}
              </button>
            ))}
          </div>
        )}
        <span>총 {count}개</span>
        <b>결제 금액</b>
        <strong>{available ? won(cartTotal(cart, menu)) : '메뉴 확인 필요'}</strong>
      </div>
      <footer>
        <button data-action-id="nav-back" onClick={onBack}><ChevronLeft aria-hidden="true" />이전</button>
        {edit || paying ? (
          <button data-action-id="order-cancel" onClick={onCancel}>주문 취소</button>
        ) : (
          <button data-action-id="confirm-edit" onClick={() => useKiosk.getState().editOrder()}>수정하기</button>
        )}
        {!paying && (
          <button className="on-review-primary" data-action-id={edit ? 'order-button' : 'confirm-yes'}
            disabled={!count || !available || (!edit && !diningChosen)} onClick={edit ? () => useKiosk.getState().requestConfirmation() : onConfirm}>
            {edit ? '주문하기' : '결제하기'}
          </button>
        )}
      </footer>
    </section>
  );
}
