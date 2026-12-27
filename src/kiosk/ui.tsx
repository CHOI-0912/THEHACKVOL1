import { useEffect, useState, type ReactNode } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { CartLine, MenuItem } from '@shared/types';
import { linePrice } from '@shared/pricing';
import { useKiosk } from './store';

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

// 도움 모드에서는 설정된 배율만큼 글씨와 버튼을 키운다.
export function useScale() {
  const helpMode = useKiosk((s) => s.helpMode);
  const scale = useKiosk((s) => s.settings.accessibilityFontScale);
  return { big: helpMode, sz: (n: number) => (helpMode ? Math.round(n * scale) : n) };
}

// 메뉴 사진. 사진을 불러오지 못하면 메뉴명이 적힌 placeholder를 표시한다.
export function MenuImage({ item, className = '' }: { item: MenuItem; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [item.image]);
  if (failed || !item.image) {
    return (
      <div
        className={`flex items-center justify-center bg-amber-50 text-center font-bold text-amber-800 ${className}`}
        style={{ fontSize: 26, padding: 12, wordBreak: 'keep-all' }}
      >
        {item.name}
      </div>
    );
  }
  return <img src={item.image} alt={item.name} className={`object-cover ${className}`} onError={() => setFailed(true)} draggable={false} />;
}

// 각 화면 상단에 표시하는 안내 문구. 도움 모드에서는 더 크고 진하게 표시한다.
export function Guide({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  const { big, sz } = useScale();
  return (
    <div className={`px-12 py-8 text-center ${big ? 'bg-brand-yellow text-black' : 'bg-white text-brand-dark'}`}>
      <div className="font-extrabold" style={{ fontSize: sz(52), wordBreak: 'keep-all' }}>
        {children}
      </div>
      {sub && (
        <div className={big ? 'mt-2 font-semibold text-black' : 'mt-2 text-gray-500'} style={{ fontSize: sz(30), wordBreak: 'keep-all' }}>
          {sub}
        </div>
      )}
    </div>
  );
}

export function describeLine(line: CartLine, menu: MenuItem[]) {
  const item = menu.find((m) => m.id === line.itemId);
  const name = (id?: string) => menu.find((m) => m.id === id)?.name;
  const parts: string[] = [];
  if (line.isSet) parts.push([name(line.sideId), name(line.drinkId)].filter(Boolean).join(' + '));
  for (const id of line.optionIds) {
    const option = item?.options.find((o) => o.id === id);
    if (option) parts.push(option.name);
  }
  return { item, title: `${item?.name ?? '알 수 없는 메뉴'}${line.isSet ? ' 세트' : ''}`, detail: parts.filter(Boolean).join(', ') };
}

// 장바구니 한 줄. 메뉴 화면 하단과 장바구니 화면에서 함께 사용한다. (두 화면이 동시에 표시되지는 않는다)
export function CartRow({ line, compact = false }: { line: CartLine; compact?: boolean }) {
  const menu = useKiosk((s) => s.menu);
  const setLineQuantity = useKiosk((s) => s.setLineQuantity);
  const removeLine = useKiosk((s) => s.removeLine);
  const { sz } = useScale();
  const { item, title, detail } = describeLine(line, menu);
  const btn = compact ? sz(64) : sz(88);
  return (
    <div className={`flex items-center gap-5 border-b border-gray-200 ${compact ? 'py-3' : 'py-6'}`}>
      {item && <MenuImage item={item} className={`shrink-0 rounded-2xl ${compact ? 'h-[84px] w-[84px]' : 'h-[150px] w-[150px]'}`} />}
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold text-brand-dark" style={{ fontSize: compact ? sz(30) : sz(40) }}>
          {title}
        </div>
        {detail && (
          <div className="truncate text-gray-600" style={{ fontSize: compact ? sz(22) : sz(28) }}>
            {detail}
          </div>
        )}
        <div className="font-extrabold text-brand-red" style={{ fontSize: compact ? sz(28) : sz(38) }}>
          {won(linePrice(line, menu))}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <button
          data-action-id={`cart-line-${line.lineId}-minus`}
          aria-label={`${title} 수량 줄이기`}
          onClick={() => setLineQuantity(line.lineId, line.quantity - 1)}
          className="flex items-center justify-center rounded-full border-4 border-gray-300 bg-white text-brand-dark"
          style={{ width: btn, height: btn }}
        >
          <Minus size={btn * 0.5} strokeWidth={3} />
        </button>
        <div className="text-center font-extrabold" style={{ fontSize: compact ? sz(34) : sz(46), minWidth: 56 }}>
          {line.quantity}
        </div>
        <button
          data-action-id={`cart-line-${line.lineId}-plus`}
          aria-label={`${title} 수량 늘리기`}
          onClick={() => setLineQuantity(line.lineId, line.quantity + 1)}
          className="flex items-center justify-center rounded-full border-4 border-brand-red bg-white text-brand-red"
          style={{ width: btn, height: btn }}
        >
          <Plus size={btn * 0.5} strokeWidth={3} />
        </button>
        <button
          data-action-id={`cart-line-${line.lineId}-remove`}
          aria-label={`${title} 삭제`}
          onClick={() => removeLine(line.lineId)}
          className="ml-2 flex items-center justify-center rounded-2xl bg-gray-100 text-gray-600"
          style={{ width: btn, height: btn }}
        >
          <Trash2 size={btn * 0.45} />
        </button>
      </div>
    </div>
  );
}
