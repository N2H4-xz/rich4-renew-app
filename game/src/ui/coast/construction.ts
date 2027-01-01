/** An observer of *visible* estate transitions. A cutscene can freeze a lot
 * for several frames, so transitions start when it is actually revealed. */
interface Lot { level: number; owner: number; chain?: boolean | number; type?: number }
export const BUILD_MS = 1150;
export class Construction {
  private active = new Map<number, { start: number; ms: number }>();

  update(id: number, old: Lot | undefined, lot: Lot, now: number, pace: number, reduce: boolean) {
    if (!old || reduce || lot.level < old.level || !lot.owner) {
      this.active.delete(id);
      return;
    }
    const build = lot.level > old.level || (lot.level && (!!old.chain !== !!lot.chain || old.type !== lot.type));
    if (build || (!old.owner && !lot.level)) {
      this.active.set(id, { start: now, ms: (build ? BUILD_MS : 480) * pace });
    } else {
      const p = this.active.get(id);
      if (p && (now - p.start >= p.ms || old.owner !== lot.owner)) this.active.delete(id);
    }
  }

  progress(id: number, now: number) {
    const p = this.active.get(id);
    return p ? Math.min(1, Math.max(0, (now - p.start) / p.ms)) : 1;
  }
}
