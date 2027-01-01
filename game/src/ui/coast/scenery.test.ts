import { describe, expect, it } from 'vitest';
import type { Board, BoardNode, Facility, Land } from '../../core/board';
import { paintScenery } from './scenery';

function node(id: number, x: number, adjacent: number[], ref = 0, noDrop = false): BoardNode {
  return { id, x, y: 0, adjacent, ref, noDrop, aux: 0, event: 0, oneWay: 0 };
}
function board(): Board {
  return {
    mapId: 0, name: 'test', lands: [], facilities: [], companies: [], landscapes: [],
    nodes: [
      node(1, 0, [2]), node(2, 48, [1, 3]), node(3, 152, [2, 4]), node(4, 200, [3], 0, true),
    ],
  };
}
function render(b: Board, x = -20, y = -20) {
  const lines: number[][] = [], plots: number[][] = [];
  let from = [0, 0], a = 0, depth = 0;
  const ctx = {
    getTransform: () => ({ b: 0, d: 1 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    beginPath() {}, stroke() {}, fill() {}, ellipse() {}, translate() {},
    save() { ++depth; }, restore() { --depth; },
    moveTo(u: number, v: number) { from = [u, v]; },
    lineTo(u: number, v: number) { lines.push([...from, u, v]); from = [u, v]; },
    rotate(angle: number) { a = angle; },
    roundRect(_u: number, _v: number, w: number, h: number) { plots.push([w, h, a]); },
  };
  paintScenery(ctx as unknown as CanvasRenderingContext2D, b,
    [{x, y}, {x: x + 256, y}, {x: x + 256, y: y + 256}, {x, y: y + 256}]);
  expect(depth).toBe(0);
  return { lines, plots };
}

describe('cached board scenery', () => {
  it('paves a real step while leaving the long link and ferry to the map', () => {
    const b = board(), before = structuredClone(b);
    const { lines } = render(b);
    expect(lines).toContainEqual([0, 0, 48, 0]);
    expect(lines.every(([x, , u]) => Math.max(x, u) <= 48)).toBe(true);
    expect(render(b).lines).toEqual(lines);
    expect(b).toEqual(before);
  });
  it('includes a road overhanging the chunk on either side and culls distant roads', () => {
    const b = board();
    expect(render(b, 0, 22).lines).toContainEqual([0, 0, 48, 0]);
    expect(render(b, 67, 0).lines).toContainEqual([0, 0, 48, 0]);
    expect(render(b, 500, 0).lines).toHaveLength(0);
  });
  it('joins out-of-order roads through a fork without cutting across its arms', () => {
    const b = board();
    b.nodes = [node(1, 0, [4]), node(2, 96, [4]), { ...node(3, 48, [4]), y: 48 }, node(4, 48, [1, 2, 3])];
    const links = render(b).lines.filter(([x, y, u, v]) => Math.hypot(x - u, y - v) >= 45
      && [x, y, u, v].every(Number.isInteger));
    expect(links.length).toBeGreaterThanOrEqual(3);
    expect(links.every(([x, y, u, v]) => Math.hypot(x - u, y - v) === 48
      && (x === 48 && y === 0 || u === 48 && v === 0))).toBe(true);
  });
  it('uses the entrance midpoint for large plots, leaving themed paths unpaved', () => {
    const b = board();
    b.mapId = 5;
    b.nodes = [node(1, 0, [2], 4001), node(2, 48, [1], 4001), node(3, 152, [], 2001)];
    b.lands = [{ id: 1, x: 152, y: -48 } as Land];
    b.facilities = [{ id: 1, x: 24, y: 72 } as Facility];
    expect(render(b)).toEqual({ lines: [], plots: [[44, 44, -Math.PI / 2], [86, 86, Math.PI / 2]] });
    for (const mapId of [4, 8, 20, -1]) expect(render({ ...b, mapId })).toEqual({ lines: [], plots: [] });
  });
});
