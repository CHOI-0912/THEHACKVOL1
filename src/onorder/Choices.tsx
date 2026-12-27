import { Check, ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { unitPrice } from '@shared/pricing';
import { useKiosk } from '../kiosk/store';
import Food from './Food';
import './Choices.css';

type ChoicesProps = {
  large: boolean;
  onBack: () => void;
  onCancel: () => void;
};

const won = (amount: number) => amount.toLocaleString('ko-KR') + '원';
const extra = (amount = 0) => amount ? (amount > 0 ? '+' : '') + won(amount) : '추가 금액 없음';

export default function Choices({ large, onBack, onCancel }: ChoicesProps) {
  const menu = useKiosk(s => s.menu);
  const draft = useKiosk(s => s.draft);
  const screen = useKiosk(s => s.screen);
  const item = menu.find(m => m.id === draft?.itemId);
  if (!item || !draft) return null;

  const side = menu.find(m => m.id === draft.sideId);
  const drink = menu.find(m => m.id === draft.drinkId);
  const total = unitPrice({ ...draft, isSet: !!draft.isSet }, menu) * draft.quantity;
  const isOptions = screen === 'options';
  const title = screen === 'set' ? '단품으로 드실까요, 세트로 드실까요?'
    : screen === 'side' ? '사이드 메뉴를 골라 주세요'
    : screen === 'drink' ? '음료를 골라 주세요'
    : '재료를 바꾸시겠어요?';

  return (
    <section className="on-choices" data-large={large} aria-labelledby="on-choices-question">
      <div className="oc-scroll" key={screen}>
        <div className="oc-heading">
          <p>{item.name}{draft.isSet && screen !== 'set' ? ' 세트' : ''}</p>
          <h1 id="on-choices-question" aria-live="polite">{title}</h1>
        </div>

        {screen === 'set' ? (
          <div className="oc-meals">
            {[false, true].map(isSet => (
              <button type="button" key={String(isSet)} data-action-id={isSet ? 'choice-set' : 'choice-single'}
                aria-pressed={draft.isSet === isSet} onClick={() => useKiosk.getState().chooseSet(isSet)}>
                <Food item={item} isSet={isSet} priority />
                <span>
                  <strong>{isSet ? '세트' : '단품'}</strong>
                  <small>{isSet ? '사이드와 음료 포함' : item.name}</small>
                  <b>{won(item.price + (isSet ? item.setPriceDelta : 0))}</b>
                </span>
                {draft.isSet === isSet ? <Check aria-hidden /> : <ChevronRight aria-hidden />}
              </button>
            ))}
          </div>
        ) : isOptions ? (
          <>
            <div className="oc-current">
              <Food item={item} priority />
              <div>
                {draft.isSet && <strong>{[side?.name, drink?.name].filter(Boolean).join(' · ')}</strong>}
                <p>{large && item.easyDescription ? item.easyDescription : item.description}</p>
                {item.allergens.length > 0 && <p>알레르기 유발 성분 · {item.allergens.join(', ')}</p>}
              </div>
            </div>
            <p className="oc-hint">그대로 드시려면 아래 ‘담기’를 눌러 주세요.</p>
            <div className="oc-options">
              {item.options.map(option => {
                const active = draft.optionIds.includes(option.id);
                return (
                  <button type="button" key={option.id} data-action-id={'option-' + option.id}
                    aria-pressed={active} onClick={() => useKiosk.getState().toggleOption(option.id)}>
                    <span>{active && <Check aria-hidden />}</span>
                    {option.name}
                    <b>{option.priceDelta ? extra(option.priceDelta) : '무료'}</b>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <p className="oc-hint">{screen === 'drink' && side ? side.name + ' 선택 완료 · ' : ''}한 가지를 선택해 주세요.</p>
            <div className="oc-grid">
              {menu.filter(m => m.category === screen).map((m, index) => {
                const selected = (screen === 'side' ? draft.sideId : draft.drinkId) === m.id;
                return (
                  <button type="button" key={m.id} disabled={m.soldOut} data-action-id={screen + '-' + m.id}
                    aria-pressed={selected} onClick={() => screen === 'side'
                      ? useKiosk.getState().selectSide(m.id) : useKiosk.getState().selectDrink(m.id)}>
                    {selected && <Check aria-hidden />}
                    <Food item={m} priority={index < 6} />
                    <strong>{m.name}</strong>
                    <b>{m.soldOut ? '품절' : extra(m.setUpcharge)}</b>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {isOptions && (
        <div className="oc-summary">
          <div className="oc-quantity">
            <button type="button" data-action-id="draft-qty-minus" aria-label="수량 줄이기" disabled={draft.quantity <= 1}
              onClick={() => useKiosk.getState().setDraftQuantity(draft.quantity - 1)}><Minus aria-hidden /></button>
            <b>{draft.quantity}개</b>
            <button type="button" data-action-id="draft-qty-plus" aria-label="수량 늘리기" disabled={draft.quantity >= 20}
              onClick={() => useKiosk.getState().setDraftQuantity(draft.quantity + 1)}><Plus aria-hidden /></button>
          </div>
          <output aria-label="선택 금액">{won(total)}</output>
        </div>
      )}
      <div className="oc-actions">
        <button type="button" data-action-id="nav-back" onClick={onBack}><ChevronLeft aria-hidden />이전</button>
        <button type="button" data-action-id="order-cancel" onClick={onCancel}>주문 취소</button>
        {isOptions && <button type="button" data-action-id="options-done" onClick={() => useKiosk.getState().finishOptions()}>담기</button>}
      </div>
    </section>
  );
}
