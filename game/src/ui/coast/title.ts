import wordmark from './art/wordmark.png';
import { icon } from './icons';
import { phrases } from '../text';

const shortcut = (action: string, art: string, label: string) =>
  `<button class="harbor-short" data-act="${action}" aria-label="${label}"><i>${icon(art)}</i><b>${label}</b></button>`;

const choice = (action: string, art: string, label: string, large = false) =>
  `<button class="title-btn sail ${action}" data-act="${action}" aria-label="${label}">
     <i>${icon(art)}</i><strong>${label}</strong>${large ? '<em aria-hidden="true"></em>' : ''}
     ${action === 'party' ? '<span class="party-live" hidden></span>' : ''}
   </button>`;

// Separate wings let the birds bank and glide independently of the painted sky.
const gull = `<svg class="harbor-gull" viewBox="0 0 64 30" fill="#fffef4">
  <path d="M33 21 Q19 0 1 5 Q16 7 30 25 L33 25Z"/>
  <path d="M31 21 Q41 3 63 6 Q45 8 35 25 L31 25Z"/>
  <ellipse cx="32" cy="23" rx="4.5" ry="2.7"/>
</svg>`;

/** Only the title's artwork and controls live here. The controller still handles the same data-act events. */
export function harborTitle(desktop: boolean, versions: boolean, version: string): string {
  const stars = [[16,16],[42,30],[35,21],[76,14],[90,38],[56,55],[85,78],[64,88],[5,68],[67,29],[19,92],[50,45]];
  return `<div class="title harbor">
    <div class="harbor-sky" aria-hidden="true">
      <span class="harbor-flock">${gull.repeat(3)}</span>${stars.map(([x,y],i) =>
      `<i style="left:${x}%;top:${y}%;animation-delay:-${(i * 1.79).toFixed(2)}s"></i>`).join('')}</div>
    <div class="harbor-choices">
      <h1><img src="${wordmark}" alt="大富翁4" draggable="false"></h1>
      <div class="title-buttons">
        ${choice('start', 'play', '開始遊戲', true)}
        ${choice('party','party','派對模式', true)}
        ${choice('load','load','讀取進度')}
        ${choice('maker','edit','自建地圖')}
      </div>
    </div>
    <nav class="harbor-more">
      ${shortcut('cards','album','圖鑑')}${shortcut('ranks','rank','排行榜')}${shortcut('option','system','設定')}
      ${desktop ? shortcut('quit','exit','回到桌面') : ''}
    </nav>
    <button class="harbor-log" data-act="log">${icon('news')}更新日誌</button>
    <footer>
      <small>${phrases('這款遊戲是大家一起完成的，感謝 GitHub 回報問題的朋友和 B 站留言區的每一條意見。')}</small>
      ${versions ? `<button data-act="ver" aria-label="選擇版本">v${version} ▾</button>` : `<b>v${version}</b>`}
    </footer>
  </div>`;
}
