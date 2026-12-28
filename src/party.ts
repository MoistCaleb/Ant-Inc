/** Everything that makes a number going up feel like something happened. Draws over the game and never changes it. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const COLORS = ['#c92a30', '#ffffff', '#1d3c7c', '#ffc21f', '#57c7e8'];
interface Bit { x: number; y: number; vx: number; vy: number; turn: number; spin: number; size: number; color: string; age: number; life: number }

export class Party {
  private readonly canvas = document.getElementById('party') as HTMLCanvasElement;
  private readonly ctx = this.canvas.getContext('2d')!;
  private readonly pops = document.getElementById('pops')!;
  private readonly bits: Bit[] = [];
  private readonly titles: { small: string; big: string }[] = [];
  private showing = false;

  /** Paper everywhere, from one point. */
  burst(x: number, y: number, n = 40, push = 420): void {
    if (calm.matches) return;
    for (let k = 0; k < n && this.bits.length < 260; k++) {
      const a = Math.random() * Math.PI * 2;
      const v = push * (0.3 + Math.random() * 0.8);
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - push * 0.5, turn: Math.random() * 6, spin: Math.random() * 14 - 7, size: 5 + Math.random() * 6, color: COLORS[k % COLORS.length], age: 0, life: 1.1 + Math.random() * 0.9 });
    }
  }
  /** Both corners at once, for the big things. */
  cannons(): void {
    this.burst(innerWidth * 0.12, innerHeight * 0.7, 80, 780);
    this.burst(innerWidth * 0.88, innerHeight * 0.7, 80, 780);
  }
  /** A few words that float up and go. */
  pop(x: number, y: number, text: string, kind = ''): void {
    if (this.pops.childElementCount > 14) return;
    const el = Object.assign(document.createElement('b'), { textContent: text, className: kind });
    el.style.left = `${Math.max(50, Math.min(innerWidth - 50, x))}px`;
    el.style.top = `${Math.max(120, y)}px`;
    this.pops.append(el);
    setTimeout(() => el.remove(), 1300);
  }
  /** Big words across the middle, one lot at a time. */
  title(small: string, big: string): void {
    if (this.titles.length < 3) this.titles.push({ small, big });
    this.next();
  }
  private next(): void {
    if (this.showing || !this.titles.length) return;
    this.showing = true;
    const { small, big } = this.titles.shift()!;
    const el = document.getElementById('title')!;
    el.children[0].textContent = small;
    el.children[1].textContent = big;
    el.hidden = false;
    setTimeout(() => {
      el.hidden = true;
      this.showing = false;
      this.next();
    }, 2800);
  }

  frame(seconds: number): void {
    const { canvas, ctx, bits } = this;
    canvas.hidden = !bits.length;
    if (!bits.length) return;
    if (canvas.width !== innerWidth || canvas.height !== innerHeight) [canvas.width, canvas.height] = [innerWidth, innerHeight];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let k = bits.length - 1; k >= 0; k--) {
      const b = bits[k];
      b.age += seconds;
      if (b.age > b.life) {
        bits.splice(k, 1);
        continue;
      }
      b.vx *= 1 - 1.6 * seconds;
      b.vy += (620 - b.vy * 1.2) * seconds;
      b.x += b.vx * seconds;
      b.y += b.vy * seconds;
      b.turn += b.spin * seconds;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (b.life - b.age) * 3);
      ctx.translate(b.x, b.y);
      ctx.rotate(b.turn);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.size / 2, (-b.size / 3) * Math.cos(b.turn * 1.7), b.size, (b.size / 1.5) * Math.cos(b.turn * 1.7));
      ctx.restore();
    }
  }
}
