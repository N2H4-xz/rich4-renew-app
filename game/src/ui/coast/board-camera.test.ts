import { describe, expect, it, vi } from 'vitest';
import '../../core/game';
import { BoardView } from '../board-view';

function board(mode = 'free', rot = 0) {
  const v: BoardView = Object.assign(Object.create(BoardView.prototype), {
    inputMode: mode, W: 880, H: 440, fy: .5, focusY: .5, dpr: 1, rot, stayFactor: 1,
    current: 0, follow: 0, userZoom: 1, baseZoom: 1, zoom: 1, cam: { x: 1152, y: 1152 },
    alpha: 1, art: {}, game: { board: { size: 2304, nodes: [
      { id: 1, x: 1152, y: 1152 }, { id: 2, x: 1700, y: 1152 },
    ] }, players: [{}, {}] }, bank: { setBoardDensity() {} }, info: { hide() {} },
    shapes: { frame: -1 }, pointers: new Map(), actors: new Map([
      [0, { x: 1152, y: 1152, visible: true }], [1, { x: 1370, y: 1200, visible: true }],
    ]),
  });
  return v;
}

describe('local board camera', () => {
  it('keeps the hovered world point under the pointer at all eight rotations', () => {
    for (let rot = 0; rot < 8; rot++) {
      const view = board('free', rot), cursor = { x: 541, y: 171 };
      const target = view.unproject(cursor.x, cursor.y);
      view.zoomBy(1.25, cursor);
      const after = view.project(target.x, target.y);
      expect(after.x).toBeCloseTo(cursor.x);
      expect(after.y).toBeCloseTo(cursor.y);
    }
  });
  it('can inspect while waiting and return to a local player without taking the turn', () => {
    const view = board('locked');
    view.zoomBy(99);
    expect(view.screenOf(0)?.zoom).toBe(4);
    view.zoomBy(.001);
    expect(view.screenOf(0)?.zoom).toBe(.5);
    view.home(1);
    expect(view.current).toBe(0);
    expect(view.screenOf(1)).toMatchObject({ x: 440, y: 220, zoom: 1 });
  });
  it('locks fixed-range targeting and scripted pans', () => {
    for (const state of [{ inputMode: 'pick' }, { picking: { onScreen: true } }, { glide: { done() {} } }]) {
      const view = board();
      Object.assign(view, state);
      view.zoomBy(2);
      expect(view.lookAt(1200, 1200)).toBe(false);
      expect(view.screenOf(0)?.zoom).toBe(1);
    }
  });

  it('temporarily restores the original field of view for an on-screen card, including cancellation', async () => {
    const view = board();
    view.zoomBy(.5);
    // Both nodes fit at 50%, only the first is in the unzoomed playing field.
    expect(view.project(1700, 1152).x).toBeLessThan(880);
    const pick = view.pickNode([1, 2], () => {}, true, false, 0);
    expect(pick.count).toBe(1);
    expect(view.screenOf(0)?.zoom).toBe(1);
    expect(view.canInspect).toBe(false);
    pick.cancel();
    expect(await pick.done).toBe(0);
    expect(view.screenOf(0)?.zoom).toBe(.5);
  });

  it('zooms and translates about a two-finger midpoint without firing a tap on release', () => {
    const view = board(), tapAt = vi.fn();
    const events = new Map<string, (e: object) => void>();
    const canvas = {
      addEventListener: (name: string, fn: (e: object) => void) => events.set(name, fn),
      setPointerCapture() {}, getBoundingClientRect: () => ({ left: 14, top: 80 }),
    };
    Object.assign(view, { canvas, tapAt });
    vi.stubGlobal('window', { addEventListener() {} });
    try { view['bindInput'](); } finally { vi.unstubAllGlobals(); }
    const touch = (action: string, id: number, x: number) => events.get('pointer' + action)!({
      pointerId: id, isPrimary: id === 1, clientX: x + 14, clientY: 300, type: 'pointer' + action,
    });
    touch('down', 1, 390);
    touch('down', 2, 490);
    touch('move', 2, 590);
    expect(view.screenOf(0)).toMatchObject({ x: expect.closeTo(490), y: expect.closeTo(220), zoom: 2 });
    touch('up', 2, 590);
    touch('up', 1, 390);
    expect(tapAt).not.toHaveBeenCalled();
  });
});
