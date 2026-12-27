import type { CartLine, MenuItem } from './types';

// 금액은 AI가 계산하지 않고, 항상 이 함수가 메뉴 데이터를 기준으로 계산한다. 서버와 키오스크가 동일한 함수를 사용한다.
export function unitPrice(line: Omit<CartLine, 'lineId' | 'quantity'>, menu: MenuItem[]): number {
  const item = menu.find((m) => m.id === line.itemId);
  if (!item) throw new Error(`존재하지 않는 메뉴입니다: ${line.itemId}`);
  let price = item.price;
  if (line.isSet) {
    price += item.setPriceDelta;
    const side = menu.find((m) => m.id === line.sideId);
    const drink = menu.find((m) => m.id === line.drinkId);
    price += side?.setUpcharge ?? 0;
    price += drink?.setUpcharge ?? 0;
  }
  for (const optionId of line.optionIds) {
    price += item.options.find((o) => o.id === optionId)?.priceDelta ?? 0;
  }
  return price;
}

export function linePrice(line: CartLine, menu: MenuItem[]): number {
  return unitPrice(line, menu) * line.quantity;
}

export function cartTotal(cart: CartLine[], menu: MenuItem[]): number {
  return cart.reduce((sum, line) => sum + linePrice(line, menu), 0);
}
