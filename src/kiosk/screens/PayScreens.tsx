import { useEffect, useState } from 'react';
import { ArrowDown, CheckCircle2, CreditCard, Loader2, Smartphone, WalletCards, XCircle } from 'lucide-react';
import type { PayMethod, TerminalPosition } from '@shared/types';
import { cartTotal, linePrice, unitPrice } from '@shared/pricing';
import { useKiosk } from '../store';
import { describeLine, Guide, MenuImage, useScale, won } from '../ui';

export function ConfirmScreen() {
  const s = useKiosk();
  const { big, sz } = useScale();
  return (
    <div className="flex h-full flex-col bg-gray-100">
      <Guide sub="아래 내용을 확인하신 뒤에 버튼을 눌러 주세요.">주문하신 내용이 맞으세요?</Guide>
      <div className="kiosk-scroll min-h-0 flex-1 overflow-y-auto bg-white px-12">
        {s.cart.map((line) => {
          const { item, title, detail } = describeLine(line, s.menu);
          return (
            <div key={line.lineId} className="flex items-center gap-8 border-b border-gray-200 py-7">
              {item && <MenuImage item={item} className="h-[180px] w-[180px] shrink-0 rounded-3xl" />}
              <div className="min-w-0 flex-1">
                <div className="font-black text-brand-dark" style={{ fontSize: sz(44), wordBreak: 'keep-all' }}>
                  {title}
                </div>
                {detail && (
                  <div className="font-medium text-gray-700" style={{ fontSize: sz(30), wordBreak: 'keep-all' }}>
                    {detail}
                  </div>
                )}
                <div className="text-gray-600" style={{ fontSize: sz(28) }}>
                  {won(unitPrice(line, s.menu))} × {line.quantity}개
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-black text-brand-dark" style={{ fontSize: sz(40) }}>
                  {line.quantity}개
                </div>
                <div className="font-black text-brand-red" style={{ fontSize: sz(40) }}>
                  {won(linePrice(line, s.menu))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="border-t-4 border-brand-red bg-white px-12 py-8">
        <div className="flex items-end justify-between">
          <span className="font-bold text-gray-700" style={{ fontSize: sz(38) }}>
            총 결제 금액
          </span>
          <span className="font-black text-brand-red" style={{ fontSize: sz(84) }}>
            {won(cartTotal(s.cart, s.menu))}
          </span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-6">
          <button
            data-action-id="confirm-edit"
            onClick={() => s.editOrder()}
            className="rounded-3xl border-4 border-gray-400 bg-white font-extrabold text-brand-dark"
            style={{ fontSize: sz(44), height: sz(150) }}
          >
            주문 수정하기
          </button>
          <button
            data-action-id="confirm-yes"
            onClick={() => s.confirmOrder()}
            className={`rounded-3xl bg-brand-red font-black text-white ${big ? 'kiosk-focus' : ''}`}
            style={{ fontSize: sz(48), height: sz(150) }}
          >
            네, 맞아요
          </button>
        </div>
      </div>
    </div>
  );
}

const METHODS: { id: PayMethod; actionId: string; title: string; easy: string; icon: typeof CreditCard }[] = [
  { id: 'card', actionId: 'pay-card', title: '신용카드', easy: '나중에 돈이 빠져나가는 카드', icon: CreditCard },
  { id: 'check', actionId: 'pay-check', title: '체크카드', easy: '통장에서 바로 빠져나가는 카드', icon: WalletCards },
  { id: 'easy', actionId: 'pay-easy', title: '간편결제', easy: '휴대전화에 등록한 결제 수단', icon: Smartphone },
];

export function PayMethodScreen() {
  const s = useKiosk();
  const { big, sz } = useScale();
  return (
    <div className="flex h-full flex-col bg-gray-100">
      <Guide sub={`결제하실 금액은 ${won(cartTotal(s.cart, s.menu))}입니다.`}>결제 수단을 골라 주세요</Guide>
      <div className="flex flex-1 flex-col justify-center gap-8 px-12">
        {METHODS.map((m) => (
          <button
            key={m.id}
            data-action-id={m.actionId}
            onClick={() => s.choosePayMethod(m.id)}
            className="flex items-center gap-10 rounded-[36px] border-4 border-gray-200 bg-white px-14 shadow-lg"
            style={{ height: sz(240) }}
          >
            <m.icon size={sz(110)} className="shrink-0 text-brand-red" />
            <div className="text-left">
              <div className="font-black text-brand-dark" style={{ fontSize: sz(60) }}>
                {m.title}
              </div>
              {big && (
                <div className="font-semibold text-gray-700" style={{ fontSize: sz(28) }}>
                  {m.easy}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

const SLOT: Record<TerminalPosition, { left: number; top: number; label: string }> = {
  'bottom-center': { left: 250, top: 470, label: '화면 아래쪽 가운데' },
  'bottom-left': { left: 120, top: 470, label: '화면 아래쪽 왼쪽' },
  'bottom-right': { left: 380, top: 470, label: '화면 아래쪽 오른쪽' },
  'side-right': { left: 510, top: 200, label: '화면 오른쪽 옆' },
  'side-left': { left: -10, top: 200, label: '화면 왼쪽 옆' },
};

// 키오스크 본체와 카드 투입구의 위치를 보여 주는 그림. 투입구의 위치는 관리자 설정(terminalPosition)을 따른다.
function TerminalGuide({ position, animate }: { position: TerminalPosition; animate: boolean }) {
  const slot = SLOT[position] ?? SLOT['bottom-center'];
  return (
    <div className="relative mx-auto" style={{ width: 620, height: 640 }} aria-hidden>
      {/* 키오스크 본체 */}
      <div className="absolute rounded-[28px] bg-gray-700" style={{ left: 110, top: 20, width: 400, height: 600 }} />
      <div className="absolute flex items-center justify-center rounded-2xl bg-gray-200 font-bold text-gray-400" style={{ left: 134, top: 44, width: 352, height: 380, fontSize: 30 }}>
        화면
      </div>
      {/* 카드 단말기 */}
      <div
        data-point-id="card-slot"
        className="kiosk-focus absolute flex flex-col items-center justify-center rounded-xl border-4 border-brand-yellow bg-gray-900"
        style={{ left: slot.left, top: slot.top, width: 120, height: 100 }}
      >
        <div className="rounded bg-black" style={{ width: 90, height: 14, boxShadow: '0 0 0 3px #FFC72C' }} />
        <div className="mt-3 font-bold text-brand-yellow" style={{ fontSize: 18 }}>
          카드 투입구
        </div>
      </div>
      {/* 카드와 화살표 */}
      <div className="absolute flex flex-col items-center" style={{ left: slot.left, top: slot.top - 210, width: 120 }}>
        <div className={animate ? 'kiosk-card-in' : ''}>
          <div className="relative rounded-xl bg-blue-600 shadow-lg" style={{ width: 84, height: 124 }}>
            <div className="absolute rounded bg-yellow-300" style={{ left: 12, top: 76, width: 26, height: 20 }} />
          </div>
        </div>
        <ArrowDown size={72} strokeWidth={4} className={`text-brand-red ${animate ? 'kiosk-blink' : ''}`} />
      </div>
    </div>
  );
}

export function PaymentScreen() {
  const s = useKiosk();
  const { sz } = useScale();
  const total = cartTotal(s.cart, s.menu);
  const position = s.settings.terminalPosition;
  const slot = SLOT[position] ?? SLOT['bottom-center'];
  const isEasy = s.payMethod === 'easy';
  const status = s.paymentStatus;

  // 결제 화면에 들어오면 주문을 서버에 먼저 등록해 둔다.
  useEffect(() => {
    if (status === 'waiting') void s.ensureOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  if (status === 'failed' || status === 'cancelled') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-10 bg-gray-100 px-16 text-center">
        <XCircle size={220} className={status === 'failed' ? 'text-brand-red' : 'text-gray-500'} />
        <div className="font-black text-brand-dark" style={{ fontSize: sz(64) }}>
          {status === 'failed' ? '결제하지 못했습니다' : '결제를 취소했습니다'}
        </div>
        <div className="font-semibold text-gray-700" style={{ fontSize: sz(36), wordBreak: 'keep-all' }}>
          {s.paymentMessage}
        </div>
        <div className="font-medium text-gray-500" style={{ fontSize: sz(30) }}>
          고르신 메뉴는 장바구니에 그대로 있습니다.
        </div>
        <div className="mt-6 grid w-full grid-cols-2 gap-6">
          <button
            data-action-id="pay-change-method"
            onClick={() => s.goBack()}
            className="rounded-3xl border-4 border-gray-400 bg-white font-extrabold text-brand-dark"
            style={{ fontSize: sz(40), height: sz(150) }}
          >
            결제 수단 다시 고르기
          </button>
          <button
            data-action-id="pay-retry"
            onClick={() => s.retryPayment()}
            className="rounded-3xl bg-brand-red font-black text-white"
            style={{ fontSize: sz(44), height: sz(150) }}
          >
            다시 결제하기
          </button>
        </div>
      </div>
    );
  }

  const processing = status === 'processing';
  return (
    <div className="flex h-full flex-col bg-gray-100">
      <Guide sub={`결제 금액 ${won(total)} · 투입구 위치: ${slot.label}`}>
        {isEasy ? '휴대전화를 단말기에 대 주세요' : `${slot.label.replace('화면 ', '')} 카드 투입구에 카드를 넣어 주세요`}
      </Guide>
      <div className="flex flex-1 flex-col items-center justify-center">
        <TerminalGuide position={position} animate={!processing} />
        {processing && (
          <div className="mt-4 flex items-center gap-5 font-extrabold text-brand-dark" style={{ fontSize: sz(44) }}>
            <Loader2 size={sz(60)} className="kiosk-spin" /> 결제를 확인하고 있습니다...
          </div>
        )}
      </div>
      <div className="border-t-4 border-brand-red bg-white px-12 py-8">
        <div className="mb-4 text-center font-semibold text-gray-500" style={{ fontSize: 24 }}>
          시연용 화면입니다. 실제 카드 단말기는 연결되어 있지 않으며, 실제 결제는 이루어지지 않습니다.
        </div>
        <div className="grid grid-cols-2 gap-6">
          <button
            data-action-id="pay-cancel"
            disabled={processing}
            onClick={() => void s.reportPayment('cancelled')}
            className="rounded-3xl border-4 border-gray-400 bg-white font-extrabold text-brand-dark disabled:opacity-40"
            style={{ fontSize: sz(40), height: sz(140) }}
          >
            결제 취소
          </button>
          <button
            data-action-id="pay-test-complete"
            disabled={processing}
            onClick={() => void s.reportPayment('approved')}
            className="rounded-3xl bg-brand-dark font-black text-white disabled:opacity-40"
            style={{ fontSize: sz(38), height: sz(140) }}
          >
            카드결제완료(테스트용)
          </button>
        </div>
      </div>
    </div>
  );
}

export function DoneScreen() {
  const s = useKiosk();
  const { sz } = useScale();
  const [left, setLeft] = useState(s.settings.resetSeconds);
  const resetSession = s.resetSession;

  // 일정 시간이 지나면 주문과 대화 세션을 초기화하고 처음 화면으로 돌아간다.
  useEffect(() => {
    const timer = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (left <= 0) resetSession();
  }, [left, resetSession]);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 bg-white px-16 text-center">
      <CheckCircle2 size={200} className="text-green-600" />
      <div className="font-black text-brand-dark" style={{ fontSize: sz(64) }}>
        주문이 완료되었습니다
      </div>
      <div className="font-bold text-gray-600" style={{ fontSize: sz(40) }}>
        주문번호
      </div>
      <div className="rounded-[48px] bg-brand-yellow px-24 py-10 font-black text-brand-red" style={{ fontSize: 280, lineHeight: 1 }}>
        {s.orderNumber}
      </div>
      <div className="font-semibold text-gray-700" style={{ fontSize: sz(38), wordBreak: 'keep-all' }}>
        {s.diningMode === 'takeOut' ? '포장 주문입니다. ' : ''}화면에 번호가 표시되면 음식을 받아 가세요.
      </div>
      <div className="font-medium text-gray-500" style={{ fontSize: sz(30) }}>
        영수증 나오는 곳: {SLOT[s.settings.receiptPosition]?.label ?? '화면 아래쪽'}
      </div>
      <button
        data-action-id="done-home"
        onClick={() => resetSession()}
        className="mt-6 rounded-3xl bg-brand-red px-20 font-black text-white"
        style={{ fontSize: sz(44), height: sz(130) }}
      >
        처음으로 ({Math.max(left, 0)}초)
      </button>
    </div>
  );
}
