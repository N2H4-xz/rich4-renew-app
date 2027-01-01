import type { Facility, Land } from '../../core/board';

/** Match the property part of Game.wealth and World.wealth. The price
 * index applies to a market quote, never to the balance sheet value. */
export function landAsset(lot: Pick<Land,'price'|'chain'|'level'|'perLevel'>) {
  return lot.price + (lot.chain ? 1 : lot.level) * lot.perLevel;
}

export function facilityAsset(plot: Pick<Facility,'price'|'level'|'fees'>, special?: number) {
  return special ?? plot.price + plot.level * (plot.fees[0] ?? 0);
}
