/** The market rounds quotes for display, while buyMarket and sell truncate
 * the whole order once. Only annotate orders where that difference is visible. */
export function tradeDetail(price: number, quote: string, shares: number) {
  if (shares <= 0) return '';
  const cash = Math.trunc(price * shares);
  const shownCents = Math.round(Number(quote) * 100) * shares;
  if (shownCents === cash * 100) return '';
  const unit = (cash / shares).toFixed(2);
  return `折合每股約 ${unit} 元 · 按原始股價計算，總額捨去小數`;
}

/** The mainland map spells this one company differently from its stock.
 * Keep the original company record and custom map labels untouched. */
export function companyLabel(mapId: number, name: string): string {
  return mapId === 1 && name === '王井府百貨' ? '王府井百貨' : name;
}

/** The AI's legacy notifications and the trading desk count the same shares.
 * Translate just those notifications, leaving card counts and save data alone. */
export function stockMessage(text: string): string {
  return text.replace(/^(.*\n\n(?:買進|賣出).+?\d+)張$/, '$1 股');
}
