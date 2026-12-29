import { Expr } from '../reactions';

/** Cloud art is 271 × 199, anchored at (127,92). Board zoom controls the
 * speaker's height, but text and portraits have their own readable scale. */
export function speechLayout(x: number, y: number, width: number, height: number, zoom: number, quote: boolean,
                             people: readonly { x: number; y: number }[] = []) {
  const top = quote ? 119 : 94, bottom = 109;
  const cap = Math.max(.01, Math.min(width/277, height/(top+bottom), 1.16));
  const head = y - zoom*82 - 5;
  const available = head/(top+bottom);
  let z = Math.min(cap, Math.max(.91,zoom), Math.max(.85,available));
  const side = Math.max(x,width-x) - zoom*36 - 6;
  const beside = available < z && side >= 277*Math.min(z,.85);
  if (beside) z = Math.min(z,side/277);
  const left = x > width/2;
  const targetX = beside ? x + (left ? -1 : 1)*(zoom*36 + 6 + (left ? 147 : 130)*z) : x;
  const targetY = beside ? y-zoom*60 : head-bottom*z;
  const cx = Math.max(130*z,Math.min(width-147*z,targetX));
  const cy = Math.max(top*z,Math.min(height-bottom*z,targetY));
  const initial = { cx,cy,z, below:false, ratio:1 };

  // Keep the familiar place above the speaker unless it covers a neighbour.
  // Allow a sideways shift first, then a full left/right placement. Protect
  // the speaker too, including at the top edge of a very small screen.
  const avoid = [{x,y}, ...people.filter(p => Math.abs(p.x-x)>1 || Math.abs(p.y-y)>1)];
  const overlap = (u: number, v: number, size = z, up = top*z, down = bottom*z) => {
    let area = 0;
    for(let i=0;i<avoid.length;i++) {
      const q = avoid[i];
      const w = Math.min(u+147*size,q.x+35*zoom) - Math.max(u-130*size,q.x-35*zoom);
      const h = Math.min(v+down,q.y+10*zoom) - Math.max(v-up,q.y-82*zoom);
      if (w>0 && h>0) area += w*h*(i ? 1 : 12);
    }
    return area;
  };
  let best = overlap(cx,cy), bx = cx, by = cy;
  if (!best) return initial;
  const tryAt = (u: number,v: number) => {
    const xx = Math.max(130*z,Math.min(width-147*z,u));
    const yy = Math.max(top*z,Math.min(height-bottom*z,v));
    const score = overlap(xx,yy) + .009 * ((xx-cx)**2+(yy-cy)**2);
    if (score < best) { best=score; bx=xx; by=yy; }
  };
  for (const q of avoid.slice(1)) {
    tryAt(q.x-35*zoom-147*z-4, cy);
    tryAt(q.x+35*zoom+130*z+4, cy);
    tryAt(cx, q.y-82*zoom-bottom*z-5);
  }
  for (const dir of [-1,1]) {
    const u = x + dir * (zoom*36 + 6 + (dir<0 ? 147 : 130)*z);
    tryAt(u, y-zoom*60);
    tryAt(u, y-zoom*24);
  }
  let choice = { ...initial, cx:bx, cy:by };
  if (!overlap(bx,by)) return choice;

  // A narrow portrait board can be too small for either side. Try the free
  // strip under the feet, and under the feet of any nearby lower neighbour.
  // Only tighten the vertical padding of the panel, never the face or type.
  const extra = quote ? 25 : 0;
  let least = overlap(bx,by);
  for (const anchor of avoid) {
    if (anchor.y < y) continue;
    const start = anchor.y + 10*zoom + 5;
    const room = height-start;
    const size = Math.min(z,room/(203*.72+extra));
    if (size < .65) continue;
    const ratio = Math.min(1,(room/size-extra)/203);
    const up = 109*ratio*size, down = (94*ratio+extra)*size;
    const u = Math.max(130*size,Math.min(width-147*size,x)), v = start+up;
    const score = overlap(u,v,size,up,down);
    if (score < least) {
      choice = { cx:u,cy:v,z:size,below:true,ratio };
      least = score;
      if (!least) break;
    }
  }
  return choice;
}

// Coordinates in the cloud's own space. Keep the point inside the same
// safety margin used by speechLayout, even at an edge or when two cars meet.
export function speechPointer(dx: number, dy: number) {
  const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x));
  if (Math.abs(dx) >= 116 && dy < 82) {
    return { side: Math.sign(dx), tipX: Math.sign(dx)*129, tipY: clamp(dy,53), base: clamp(dy*.56,20) };
  }
  return { side: 0, tipX: clamp(dx,113), tipY: 102, base: clamp(dx*.72,63) };
}

/** Rounded hand-lettering panel with a pointer that follows the speaker
 * independently of the text. The centre never moves when its tail changes. */
export function drawSpeech(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, dx: number, dy: number, vertical: number) {
  const {side, tipX, tipY, base} = speechPointer(dx,dy);
  ctx.save();
  ctx.translate(x,y); ctx.scale(z,z*vertical);
  ctx.beginPath();
  ctx.moveTo(-104,-40);
  ctx.bezierCurveTo(-99,-62,-80,-72,-58,-65);
  ctx.bezierCurveTo(-44,-78,-20,-80,-1,-69);
  ctx.bezierCurveTo(21,-81,46,-78,59,-65);
  ctx.bezierCurveTo(82,-72,102,-59,105,-40);
  if (side > 0) {
    ctx.quadraticCurveTo(116,-33,116,base-12);
    ctx.lineTo(tipX,tipY); ctx.lineTo(116,base+12);
    ctx.quadraticCurveTo(116,37,104,42);
  } else {
    ctx.bezierCurveTo(131,-29,132,27,104,42);
  }
  ctx.quadraticCurveTo(99,63,78,63);
  if (!side) {
    ctx.lineTo(base+15,63);
    ctx.quadraticCurveTo(base+11,63,tipX,tipY);
    ctx.quadraticCurveTo(base-11,63,base-15,63);
  }
  ctx.lineTo(-78,63);
  ctx.quadraticCurveTo(-100,63,-104,42);
  if (side < 0) {
    ctx.quadraticCurveTo(-116,37,-116,base+12);
    ctx.lineTo(tipX,tipY); ctx.lineTo(-116,base-12);
    ctx.quadraticCurveTo(-116,-33,-104,-40);
  } else {
    ctx.bezierCurveTo(-132,27,-131,-29,-104,-40);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.translate(0,3); ctx.strokeStyle = 'rgba(63,28,32,.38)'; ctx.lineWidth = 12; ctx.stroke();
  ctx.translate(0,-3); ctx.strokeStyle = '#792b24'; ctx.lineWidth = 11; ctx.stroke();
  ctx.strokeStyle = '#e75036'; ctx.lineWidth = 8; ctx.stroke();
  ctx.strokeStyle = '#ffba64'; ctx.lineWidth = 3; ctx.stroke();
  const paper = ctx.createLinearGradient(0,-72,0,67);
  paper.addColorStop(0,'#fffcde'); paper.addColorStop(.45,'#fffef8'); paper.addColorStop(1,'#fff1ca');
  ctx.fillStyle = paper; ctx.fill();
  ctx.restore();
}

/** Small reaction marks keep the board portrait recognisable across lines. */
export function reactionMark(ctx: CanvasRenderingContext2D, face: number, x: number, y: number, z: number) {
  if (face === Expr.normal) return;
  ctx.save();
  ctx.translate(x,y); ctx.scale(z,z);
  ctx.strokeStyle = '#fffdf4'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.4;
  const drop = (dx: number,dy: number) => {
    ctx.beginPath(); ctx.moveTo(dx,dy-8);
    ctx.bezierCurveTo(dx-16,dy+13,dx+16,dy+13,dx,dy-8);
    ctx.fillStyle = '#28a8ee'; ctx.stroke(); ctx.fill();
    ctx.fillStyle = 'white'; ctx.beginPath(); ctx.arc(dx-2,dy+2,1.5,0,2*Math.PI); ctx.fill();
  };
  if (face === Expr.cry) { drop(-37,37); drop(-4,38); }
  else if (face === Expr.nervous) drop(0,4);
  else {
    const glyph = face===Expr.surprised ? '!' : face===Expr.overjoyed ? '♥' : face===Expr.frown ? '!' : '✦';
    ctx.font = 'bold 23px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = face===Expr.frown || face===Expr.overjoyed ? '#ed4134' : '#f39a08';
    ctx.rotate(face===Expr.frown ? -.24 : .18);
    ctx.strokeText(glyph,0,0); ctx.fillText(glyph,0,0);
    if (face===Expr.laugh) { ctx.scale(.55,.55); ctx.strokeText(glyph,17,20); ctx.fillText(glyph,17,20); }
  }
  ctx.restore();
}
