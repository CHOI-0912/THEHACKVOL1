import type { MouseEvent } from 'react';
import { Barcode, Check, ChevronLeft, CreditCard, Smartphone } from 'lucide-react';
import { cartTotal } from '@shared/pricing';
import { currentSource } from '../kiosk/inputSource';
import { useKiosk } from '../kiosk/store';
import Terminal from './Terminal';
import './Pay.css';

type Result = 'approved' | 'failed' | 'cancelled';
export interface PayProps {
  large: boolean;
  reducedMotion: boolean;
  onBack: () => void;
  onResult: (result: Result) => void;
  busy: boolean;
  error?: string;
}

export default function Pay({ large, reducedMotion, onBack, onResult, busy, error }: PayProps) {
  const settings = useKiosk(s => s.settings);
  const paymentStatus = useKiosk(s => s.paymentStatus);
  const paymentMessage = useKiosk(s => s.paymentMessage);
  const method = useKiosk(s => s.payMethod);
  const cart = useKiosk(s => s.cart);
  const menu = useKiosk(s => s.menu);
  const direction = settings?.terminalDirection;
  const available = cart.length > 0 && cart.every(line => menu.some(item => item.id === line.itemId));
  const easy = method === 'easy';
  const done = paymentStatus === 'success';
  const processing = !done && (busy || paymentStatus === 'processing');
  const locked = processing || done;
  const resetTerminal = paymentStatus === 'failed' || paymentStatus === 'cancelled';
  const retry = resetTerminal || !!error;

  function submit(event: MouseEvent<HTMLButtonElement>, result: Result) {
    if (locked || !event.isTrusted || currentSource() !== 'user') return;
    if (result === 'approved' && (!available || !method)) return;
    if (result === 'approved' && resetTerminal) {
      useKiosk.getState().retryPayment();
      return;
    }
    onResult(result);
  }

  return (
    <section className="on-pay" data-large={large} aria-labelledby="on-pay-title">
      <div className="on-pay-main">
        <h1 id="on-pay-title">{easy ? '간편결제' : method === 'check' ? '체크카드 결제' : '신용카드 결제'}</h1>
        <div className="on-pay-total">
          결제 금액
          <strong>{available ? cartTotal(cart, menu).toLocaleString('ko-KR') + '원' : '메뉴 확인 필요'}</strong>
        </div>
        {easy ? (
          <div className="on-pay-phone" role="status">
            {done ? '결제가 끝났어요' : processing ? '결제 중이에요' : '휴대폰의 결제 바코드를 보여 주세요'}
            <div aria-hidden="true" data-terminal-slot="">
              <Smartphone strokeWidth={1.25} />
              {done ? <Check /> : <Barcode />}
            </div>
          </div>
        ) : (
          <Terminal position={settings?.terminalPosition} direction={direction} large={large}
            status={processing ? 'processing' : paymentStatus} reducedMotion={reducedMotion} />
        )}
        <div className="on-pay-actions">
          <p>가상 단말기입니다. 실제로 결제되지 않아요.</p>
          {retry && !locked && (
            <p role="alert">{error || paymentMessage || (paymentStatus === 'cancelled' ? '결제를 취소했어요.' : '결제가 되지 않았어요. 다시 시도해 주세요.')}</p>
          )}
          <button type="button" data-action-id={resetTerminal ? 'virtual-retry' : 'pay-test-complete'} className="on-pay-approve"
            disabled={locked || !method || !available} onClick={e => submit(e, 'approved')}>
            {done ? <Check /> : easy ? <Smartphone /> : <CreditCard />}
            {done ? '결제 완료' : processing ? '결제 중' : resetTerminal ? '다시 결제하기' : '카드결제완료(테스트용)'}
          </button>
          {!resetTerminal && <button type="button" data-action-id="virtual-fail" className="on-pay-fail"
            disabled={locked} onClick={e => submit(e, 'failed')}>결제 실패 체험</button>}
        </div>
      </div>
      <footer>
        <button type="button" data-action-id="nav-back" disabled={locked} onClick={onBack}>
          <ChevronLeft aria-hidden="true" />이전
        </button>
        <button type="button" data-action-id="virtual-cancel" disabled={locked || resetTerminal}
          onClick={e => submit(e, 'cancelled')}>결제 취소</button>
      </footer>
    </section>
  );
}
