/**
 * Remote dice (遙控骰子, docs/rules/09 §7.5). The green tray uses the same pip layouts
 * as the rolling dice. The chosen face spins before returning 1..6 or -1 to cancel.
 */
import type { Ask } from '../../core/types';
import { askScreens } from './registry';
import { audio } from '../audio';
import { pipPositions } from '../coast/dice';
import { remoteTray } from '../coast/remote-tray';
import { face } from './place-scene';
import './remote-dice.css';

type Choose = Extract<Ask, { t: 'choose' }>;

askScreens['choose:remote-dice'] = (ctx, ask) => {
  const a = ask as Choose;
  const p = ctx.game.players[a.p];
  return new Promise(resolve => {
    const ov = document.createElement('div');
    ov.className = 'rd-ov';
    const dice = [1, 2, 3, 4, 5, 6].map(n => {
      const pips = pipPositions[n].map(k =>
        `<i style="grid-area:${Math.floor(k/3)+1} / ${k%3+1}"></i>`).join('');
      return `<button class="rd-die" data-v="${n}" style="--i:${n-1}" aria-label="${n}">
        <span class="rd-ivory" aria-hidden="true">${pips}</span></button>`;
    }).join('');
    ov.innerHTML = `<div class="rd-card">
      <div class="rd-ribbon">${p ? `<span class="rd-face">${face(ctx, p.character)}</span>` : ''}遙控骰子</div>
      <div class="rd-text">選擇要擲出的點數</div>
      <div class="rd-tray">${dice}</div>
      <div class="rd-actions">
        <button class="candy ghost rd-cancel">取消</button>
        <b class="rd-name">遙控骰子</b>
        <button class="candy rd-look">看棋盤</button>
      </div></div>
      <button class="candy rd-return">返回選點</button>`;
    let done = false;
    const finish = (v: number) => {
      if (done) return;
      done = true;
      ro.disconnect();
      ov.classList.add('out');
      setTimeout(() => { ov.remove(); resolve(v); }, v > 0 ? 420 : 160);
    };
    ov.addEventListener('click', e => {
      if (done) return;
      const t = e.target as HTMLElement, b = t.closest<HTMLElement>('.rd-die');
      // Peeking stays inside this one unanswered question. No tool is consumed.
      if (ov.classList.contains('rd-peek') || t.closest('.rd-look')) {
        const peek = ov.classList.toggle('rd-peek');
        const focus = ov.querySelector<HTMLButtonElement>(peek ? '.rd-return' : '.rd-look');
        focus?.focus({ preventScroll: true });
        return;
      }
      if (b) { audio.ui('yes'); b.classList.add('pick'); finish(Number(b.dataset.v)); return; }
      if (t.closest('.rd-cancel') || t === ov) { audio.ui('no'); finish(-1); }
    });
    ctx.area.append(ov);
    // The faces' size is worked out here from the room the map area leaves (not from container units or the art's
    // own pixels, which WebKit sized differently): measure the card around a probe size, then take the biggest face
    // for 3×2 or 6×1 that fits inside the card, and the card inside the area. Again on rotation.
    const tray = ov.querySelector<HTMLElement>('.rd-tray')!, card = ov.querySelector<HTMLElement>('.rd-card')!;
    const fit = () => {
      if (!ov.isConnected) { ro.disconnect(); return; }
      const os = getComputedStyle(ov);
      const W = ov.clientWidth - parseFloat(os.paddingLeft) - parseFloat(os.paddingRight);
      const H = ov.clientHeight - parseFloat(os.paddingTop) - parseFloat(os.paddingBottom);
      ov.classList.toggle('rd-compact', H < 330 || W < 620);
      ov.classList.toggle('rd-small', W < 336);
      if (W <= 0 || H <= 0) return;
      const PROBE = 60;
      tray.style.setProperty('--cols', '3'); tray.style.setProperty('--d', `${PROBE}px`);
      const gap = parseFloat(getComputedStyle(tray).columnGap) || 0;
      const chromeW = card.offsetWidth - (3 * PROBE + 2 * gap), chromeH = card.offsetHeight - (2 * PROBE + gap);
      const fit = remoteTray(W, H, chromeW, chromeH, gap);
      ov.classList.toggle('rd-side', fit.side);
      tray.style.setProperty('--cols', String(fit.cols));
      tray.style.setProperty('--d', `${fit.size}px`);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(ov);
    fit();
  });
};
