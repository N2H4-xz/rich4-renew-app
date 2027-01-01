/** Keep the centre and the approach to the next square clear on a wide board.
 * On smaller screens prefer a single low row when the six targets still fit. */
export function remoteTray(w: number, h: number, chromeX: number, chromeY: number, gap: number) {
  const sideWidth = Math.min(w * .39, 402);
  const size = (cols: number, span: number, cap: number) => Math.floor(Math.min(cap,
    (span - chromeX - gap * (cols-1))/cols,
    (h - chromeY - gap * (6/cols-1))/(6/cols)));
  const side = size(3, sideWidth, 102);
  if (side >= 46) return { side: true, cols: 3, size: side };
  const row = size(6, w, 66);
  if (row >= 38) return { side: false, cols: 6, size: row };
  return { side: false, cols: 3, size: Math.max(28, size(3, w, 68)) };
}
