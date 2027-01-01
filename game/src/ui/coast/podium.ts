import { Pawns } from './pawns';
import { figurine } from './figures';

/** Monthly report. Keep only the four little standees, not another copy of
 * every actor's atlas for the lifetime of the scene. */
export class Podium {
  private readonly cast = new Pawns(1,false);
  private readonly figures = new Map<number, HTMLCanvasElement>();
  private closed = false;

  async prepare(characters: number[]) {
    try {
      for (const [i,character] of characters.entries()) {
        if (this.closed) return;
        await this.cast.prepare(0,character,0);
        if (this.closed) return;
        const canvas = document.createElement('canvas');
        canvas.width = 180; canvas.height = 220;
        const ctx = canvas.getContext('2d');
        if (ctx && this.cast.draw(ctx,0,{
          character, vehicle:0, x:0, y:0, dir:i<characters.length/2 ? 0 : 7,
          rot:0, now:0, pace:1, reduced:true,
        },{x:90,y:178},2.25)) this.figures.set(i,canvas);
      }
    } finally {
      this.cast.destroy();
    }
  }

  close() {
    this.closed = true;
    this.figures.clear();
  }

  portrait(parent: HTMLElement, character: number, x: number, y: number) {
    const picture = new Image();
    picture.src = figurine('portrait',character)!;
    picture.className = 'mr-portrait';
    picture.alt = '';
    picture.style.left = `${x-33}px`;
    picture.style.top = `${y-33}px`;
    parent.append(picture);
  }

  place(parent: HTMLElement, i: number, character: number, x: number, baseline: number,
        award: 'champion' | 'unlucky' | null) {
    const figure = this.figures.get(i);
    if (figure) {
      figure.className = 'mr-figure';
      figure.style.left = `${x-45}px`;
      figure.style.top = `${baseline-89}px`;
      parent.append(figure);
    } else this.portrait(parent,character,x,baseline-34);
    if (!award) return;
    const badge = document.createElement('div');
    badge.className = 'mr-medal ' + award;
    badge.style.left = `${x}px`;
    badge.style.top = `${baseline-112}px`;
    badge.textContent = award === 'champion' ? '★' : '☂';
    parent.append(badge);
  }
}
