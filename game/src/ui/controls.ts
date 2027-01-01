/** Toolbar and GO controls. The original input order and drag coordinates are preserved. */
import { icon } from './coast/icons';
import { rollPosition, type RollAnchor } from './coast/roll-placement';
import { audio } from './audio';

const toolIcons: Record<string, string> = { autopilot: 'auto', tool: 'tools', card: 'cards', trade: 'market', stock: 'stocks' };
export const TOOLBAR = [
  { key: 'help', label: '說明' },
  { key: 'system', label: '系統' },
  { key: 'autopilot', label: '托管' },
  { key: 'load', label: '讀檔' },
  { key: 'save', label: '存檔' },
  { key: 'map', label: '地圖' },
  { key: 'info', label: '查詢' },
  { key: 'tool', label: '道具' },
  { key: 'card', label: '卡片' },
  { key: 'trade', label: '黑市' },
  { key: 'stock', label: '股市' },
] as const;
export type ToolbarKey = (typeof TOOLBAR)[number]['key'];

export class Toolbar {
  readonly el: HTMLElement;
  onAction: (key: ToolbarKey) => void = () => {};
  private readonly autoButton: HTMLButtonElement;
  private readonly status = document.createElement('div');
  private hintTimer?: number;

  constructor() {
    this.el = document.createElement('nav');
    this.el.className = 'toolbar';
    TOOLBAR.forEach(t => {
      const b = document.createElement('button');
      b.className = 'tb';
      b.dataset.key = t.key;
      b.title = t.label;
      b.innerHTML = `<i>${icon(toolIcons[t.key] ?? t.key)}</i><span>${t.label}</span>`;
      // Hover (mouse) plays Effect#0, pressing a cell #1 (rich4.asm:11373-11407, 11008-11024).
      b.onpointerenter = e => { if (e.pointerType === 'mouse') audio.ui('hover'); };
      b.onpointerdown = () => audio.ui('click');
      b.onclick = () => this.onAction(t.key);
      this.el.append(b);
    });
    this.autoButton = this.el.querySelector<HTMLButtonElement>('[data-key="autopilot"]')!;
    this.status.className = 'toolbar-status';
    this.status.setAttribute('role', 'status');
    this.el.append(this.status);
  }

  setAutopilot(active: boolean) {
    const b = this.autoButton;
    if (b.getAttribute('aria-pressed') === String(active)) return;
    b.setAttribute('aria-pressed', String(active));
    b.title = active ? '取消托管' : '托管';
    b.setAttribute('aria-label', b.title);
    b.querySelector('span')!.textContent = b.title;
  }

  /** This feedback cannot replace an outstanding question in the HUD. */
  hint(text: string) {
    window.clearTimeout(this.hintTimer);
    this.status.textContent = text;
    this.hintTimer = window.setTimeout(() => { this.status.textContent = ''; }, 1900);
  }

  /** Turn actions only work while a human decides to roll (the original's input gate, 09 §1.4). */
  setTurnOpen(open: boolean) { this.el.classList.toggle('turn-open', open); }
}

/** The count selectors follow the original travel modes (walk, motorcycle, car, and boat). */
const CAPACITY = [1, 2, 3, 1];

export class GoButton {
  readonly el: HTMLElement;
  private face: HTMLElement;
  private hit: HTMLButtonElement;
  private slots: HTMLElement;
  private state = 0;
  private resolve: ((dice: number) => void) | null = null;
  private dice = 1;
  private vehicle = 0;
  private stopped = false;
  private slotsHtml = '';
  /** 盛世起航's 全速前進 switch beside the dice (the sail's top level), and whether it is on. */
  private fullBtn: HTMLButtonElement;
  private full = false;
  private fullOffered = false;
  /** Position as fractions of the map area, kept for the session (the original does not save it either). */
  private pos = { x: 0.97, y: 0.97 };
  /**
   * The current player's spot in the map area, when known. The original draws GO at (180,120) of its 440×440
   * view, which is centred on the player at (220,260) (09 §5.4), so the button rides just above the character;
   * here it keeps that offset (in original pixels) from the character, and a drag changes the offset.
   */
  anchor: (() => RollAnchor | null) | null = null;
  private offset: { x: number; y: number } | null = null;
  private raf = 0;

  constructor(readonly area: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'go';
    this.face = document.createElement('div');
    this.face.className = 'go-face';
    this.face.draggable = false;
    this.face.title = '拖曳調整位置';
    this.slots = document.createElement('div');
    this.slots.className = 'go-slots';
    const hit = this.hit = document.createElement('button');
    hit.className = 'go-hit';
    hit.setAttribute('aria-label', '出發');
    this.fullBtn = document.createElement('button');
    this.fullBtn.className = 'go-full';
    this.fullBtn.innerHTML = '<span>全速</span><span>前進</span>';
    this.fullBtn.onclick = e => { e.stopPropagation(); audio.ui('click'); this.full = !this.full; this.render(); };
    this.el.append(this.face, this.slots, hit, this.fullBtn);
    // iOS can drop a tap's click when the page changes under it. Keep the pointer-up shortcut.
    let down = -1;
    hit.addEventListener('pointerdown', e => { down = e.pointerId; });
    hit.addEventListener('pointerup', e => { if (e.pointerId === down) { down = -1; this.go(); } });
    hit.addEventListener('pointercancel', () => { down = -1; });
    hit.onclick = () => this.go(); // keyboard and mouse; a second call does nothing once answered
    this.slots.onclick = e => {
      const s = (e.target as HTMLElement).closest<HTMLElement>('[data-n]');
      if (!s || this.stopped) return;
      audio.ui('click'); // dice count (rich4.asm:10669-10735)
      this.dice = Number(s.dataset.n);
      this.render();
    };
    this.bindDrag();
    area.append(this.el);
    this.hide();
  }

  /** Shows the button for a human's turn; resolves with the dice count when GO is pressed. */
  show(vehicle: number, dice: number, maxDice: number, stopped: boolean, turtle: boolean, fullSpeed = false): Promise<number> {
    this.vehicle = vehicle;
    this.fullOffered = fullSpeed && !stopped;
    if (!this.fullOffered) this.full = false;
    this.dice = Math.max(1, Math.min(maxDice, dice));
    this.stopped = stopped;
    this.state = turtle ? 4 : stopped ? 2 : 0;
    this.el.hidden = false;
    this.place();
    this.render();
    cancelAnimationFrame(this.raf);
    const ride = () => { if (this.el.hidden) return; if (!this.dragging) this.place(); this.raf = requestAnimationFrame(ride); };
    this.raf = requestAnimationFrame(ride);
    return new Promise(r => { this.resolve = r; });
  }

  hide() {
    this.el.hidden = true;
    cancelAnimationFrame(this.raf);
  }

  /** The 全速前進 switch is on (盛世起航). */
  fullOn(): boolean { return this.fullOffered && this.full; }

  /** The number of dice currently picked on the button (kept across a card / tool used before rolling). */
  picked(): number { return this.dice; }

  /** Cancels a pending GO (another action answered the turn). */
  cancel() { this.resolve = null; this.hide(); }

  private go() {
    const r = this.resolve;
    if (!r) return;
    audio.ui('click'); // GO (rich4.asm:10750)
    this.resolve = null;
    this.hide();
    r(this.dice);
  }

  private render() {
    const capacity = CAPACITY[this.vehicle] ?? 1;
    this.el.dataset.mode = this.state === 4 ? 'slow' : this.stopped ? 'skip' : 'go';
    this.hit.textContent = this.state === 4 ? '慢行' : this.stopped ? '暫停' : 'GO';
    this.hit.setAttribute('aria-label', this.state === 4 ? '慢行' : this.stopped ? '暫停一回合' : '出發');
    const html = Array.from({ length: capacity }, (_, i) => {
      const lit = i < this.dice && !this.stopped;
      return `<button data-n="${i + 1}" aria-label="${i + 1} 顆骰子" aria-pressed="${lit}"${lit ? ' data-on' : ''}>${'<i></i>'.repeat(i + 1)}</button>`;
    }).join('');
    if (html !== this.slotsHtml) { this.slotsHtml = html; this.slots.innerHTML = html; }
    this.fullBtn.hidden = !this.fullOffered;
    this.el.classList.toggle('has-full', this.fullOffered);
    this.fullBtn.classList.toggle('on', this.full);
    this.slots.classList.toggle('full', this.fullOn());
  }

  private dragging = false;

  /** The button's last size (0 while hidden, so kept from when it showed). */
  private size = { w: 72, h: 67 };

  /** Where the button stands, or would while hidden: its box in the map area (即時制's cooldown takes its place). */
  spot(): { x: number; y: number; w: number; h: number } {
    if (this.el.offsetWidth) this.size = { w: this.el.offsetWidth, h: this.el.offsetHeight };
    const { w, h } = this.size;
    const aw = this.area.clientWidth, ah = this.area.clientHeight;
    const at = this.anchor?.();
    if (at && !this.offset) return rollPosition(at, aw, ah, w, h, this.fullOffered);
    // An explicit drag still follows the player at the board's zoom.
    const l = at && this.offset ? at.x + this.offset.x * at.zoom : this.pos.x * (aw - w);
    const t = at && this.offset ? at.y + this.offset.y * at.zoom : this.pos.y * (ah - h);
    return { x: Math.max(0, Math.min(aw - w, l)), y: Math.max(0, Math.min(ah - h, t)), w, h };
  }

  private place() {
    const { x, y } = this.spot();
    this.el.style.left = `${x}px`;
    this.el.style.top = `${y}px`;
  }

  /** The blue grip drags the button (09 §5.4). */
  private bindDrag() {
    let start: { x: number; y: number; l: number; t: number; moved: boolean } | null = null;
    this.face.addEventListener('pointerdown', e => {
      e.preventDefault();
      this.face.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY, l: this.el.offsetLeft, t: this.el.offsetTop, moved: false };
      this.dragging = true;
    });
    this.face.addEventListener('pointermove', e => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) start.moved = true;
      const aw = this.area.clientWidth - this.el.offsetWidth, ah = this.area.clientHeight - this.el.offsetHeight;
      const l = Math.max(0, Math.min(aw, start.l + dx)), t = Math.max(0, Math.min(ah, start.t + dy));
      this.el.style.left = `${l}px`; this.el.style.top = `${t}px`;
      this.pos = { x: aw > 0 ? l / aw : 0, y: ah > 0 ? t / ah : 0 };
      const at = this.anchor?.();
      if (at && at.zoom > 0) this.offset = { x: (l - at.x) / at.zoom, y: (t - at.y) / at.zoom };
    });
    this.face.addEventListener('pointerup', () => { start = null; this.dragging = false; });
    this.face.addEventListener('pointercancel', () => { start = null; this.dragging = false; });
    new ResizeObserver(() => { if (!this.el.hidden) this.place(); }).observe(this.area);
  }
}
