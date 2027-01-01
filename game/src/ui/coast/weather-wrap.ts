/** A camera pan can carry a whole band of flakes over one edge in one frame.
 * Keep each one's overshoot so the band enters at its original spacing. */
export function wrapParticle(p: number, span: number, pad: number) {
  const width = span + 2 * pad;
  return p >= -pad && p < span + pad ? p : p - Math.floor((p + pad) / width) * width;
}
