import { afterEach, describe, expect, it, vi } from 'vitest';
import { estateSprite, paintEstate, type EstateSpec } from './estate';

const lot: EstateSpec = Object.freeze({ id: 14, mapId: 0, frame: 0, owner: 2, color: 0x1e80ca, chain: false, level: 1 });

function recorder() {
  const stack: number[] = [], transforms: number[][] = [], labels: string[] = [];
  const calls: number[][] = [];
  function record(...a: number[]) {
    if (!a.every(Number.isFinite)) throw new Error('Invalid projected coordinate');
    calls.push(a);
  }
  const drawImage = vi.fn();
  const ctx = {
    globalAlpha: 1,
    save() { stack.push(this.globalAlpha); },
    restore() { this.globalAlpha = stack.pop()!; },
    createLinearGradient() { return { addColorStop() {} }; },
    setTransform: record,
    transform(...matrix: number[]) { transforms.push(matrix); record(...matrix); },
    scale: record, translate: record, rotate: record, ellipse: record,
    arcTo: record, moveTo: record, lineTo: record, bezierCurveTo: record, rect: record,
    fillText(label: string) { labels.push(label); },
    fill() {}, beginPath() {}, closePath() {}, stroke() {}, clip() {}, strokeText() {}, drawImage,
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, stack, calls, transforms, labels, drawImage };
}
afterEach(() => vi.unstubAllGlobals());

describe('estate miniatures', () => {
  it('projects the foundation in the same eight directions as the board', () => {
    for (let frame = 0; frame < 8; frame++) {
      const { ctx, transforms } = recorder();
      paintEstate(ctx, { ...lot, frame, level: 0 }, 3, 5, 1, .56);
      const a = -(22.5 + 45 * frame) * Math.PI / 180;
      const ground = transforms.find(([, , , d]) => d !== Math.SQRT1_2)!;
      expect(ground[0]).toBeCloseTo(Math.cos(a));
      expect(ground[1]).toBeCloseTo(Math.sin(a) * Math.SQRT1_2);
      expect(ground[2]).toBeCloseTo(-Math.sin(a));
      expect(ground[3]).toBeCloseTo(Math.cos(a) * Math.SQRT1_2);
    }
  });

  it('leaves the game and canvas state alone while a roof or flag is in flight', () => {
    const { ctx, stack, labels, calls } = recorder();
    const random = vi.spyOn(Math, 'random');
    try {
      for (const level of [0, 1, 2, 3, 4, 5, 6]) {
        const spec = Object.freeze({ ...lot, level: level === 6 ? 1 : level, chain: level === 6 });
        for (const t of [0, .13, .37, .5, .64, .76, .85, .93, .999]) {
          paintEstate(ctx, spec, 13, 18, 2.75, t);
        }
      }
      expect(random).not.toHaveBeenCalled();
    } finally { random.mockRestore(); }
    expect(labels).toContain('2P');
    expect(stack).toHaveLength(0);
    expect(ctx.globalAlpha).toBe(1);
    expect(calls.length).toBeGreaterThan(0);
  });

  it('shares one anchored bitmap with hit testing and separates ownership, level and shop art', () => {
    vi.stubGlobal('document', { createElement() { return { getContext: () => recorder().ctx }; } });
    const { ctx, drawImage } = recorder();
    const sprite = estateSprite(lot);
    const { ax, ay, w, h, scale, img } = sprite;
    paintEstate(ctx, lot, 130, 91, 2);
    expect(drawImage).toHaveBeenCalledWith(img, 130 - ax * scale * 2, 91 - ay * scale * 2, w * scale * 2, h * scale * 2);
    expect(estateSprite({ ...lot, id: 19 })).toBe(sprite);
    expect(estateSprite({ ...lot, frame: 2 })).not.toBe(sprite);
    expect(estateSprite({ ...lot, mapId: 2 })).not.toBe(sprite);
    expect(estateSprite({ ...lot, owner: 3 })).not.toBe(sprite);
    expect(estateSprite({ ...lot, chain: true })).not.toBe(sprite);
    expect(estateSprite({ ...lot, level: 5 }).ay).toBeGreaterThan(ay);
  });
});
