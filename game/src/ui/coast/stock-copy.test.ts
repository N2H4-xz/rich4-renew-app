import { expect, it } from 'vitest';
import { companyLabel, stockMessage, tradeDetail } from './stock-copy';
import { formatPrice } from '../../core/modules/stocks';

it('explains the 11.35 quote and 1134 settlement without changing the price', () => {
  const price = Math.fround(11.349999);
  expect(formatPrice(price)).toBe('11.35');
  expect(Math.trunc(price * 100)).toBe(1134);
  expect(tradeDetail(price,formatPrice(price),100)).toContain('11.34');
  expect(tradeDetail(11.35,'11.35',100)).toBe('');
  expect(tradeDetail(price,'11.35',0)).toBe('');
});
it('matches the exchange name on the mainland dividend statement and map', () => {
  expect(companyLabel(1,'王井府百貨')).toBe('王府井百貨');
  expect(companyLabel(1,'王府井百貨')).toBe('王府井百貨');
  expect(companyLabel(5001,'王井府百貨')).toBe('王井府百貨');
});
it('only harmonizes the quantity unit on market trades', () => {
  for (const verb of ['買進','賣出']) {
    expect(stockMessage(`甲\n\n${verb}百貨2236張`)).toBe(`甲\n\n${verb}百貨2236 股`);
  }
  expect(stockMessage('甲\n\n中獎彩券1張')).toBe('甲\n\n中獎彩券1張');
  expect(stockMessage('剩下卡片2張')).toBe('剩下卡片2張');
});
