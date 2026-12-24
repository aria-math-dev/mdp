import { useEffect, useRef } from 'react';
import type { Tier } from '../core/labs';

export interface Line { id: string; tier: Tier | null; off: number }
const COLOUR: Record<Tier, string> = { ok: '#4cc07f', improve: '#ffab4a', urgent: '#ff8f8c' };
const hump = (d: number, wide: number) => Math.exp(-((d / wide) ** 2));

/** The report as lines: one per result. A healthy result runs nearly flat, and the further a result is outside
 *  its healthy range the harder its line jumps. Each line runs into its own row of the report. Pointing at a line tells the report which row it is, and back. */
export function Signal({ lines, hot, onPoint }: { lines: Line[]; hot: string; onPoint: (id: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), live = useRef({ hot, onPoint, kick: () => {} });
  live.current.hot = hot; live.current.onPoint = onPoint;
  useEffect(() => { live.current.kick(); }, [hot]);
  useEffect(() => {
    const el = ref.current!, box = el.parentElement!, paper = box.querySelector('.paper')!, g = el.getContext('2d'); if (!g) return;
    const still = matchMedia('(prefers-reduced-motion:reduce)'), lift = lines.map(() => 0);
    let w = 0, h = 0, frame = 0, seen = true, last = 0, time = 0, x = 0, y = -1, tx = 0, speed = 0, told = '', rest = 0, quiet = false;
    let level: number[] = []; const base = (i: number) => level[i] ?? 0;
    const draw = () => {
      g.clearRect(0, 0, w, h); g.lineJoin = 'round';
      const wide = Math.max(46, w * .045);
      lines.forEach((l, i) => {
        const up = lift[i], tall = (16 + 150 * l.off) * (.16 + .84 * up) + speed * 46 * up;
        const at = y < 0 ? rest : x;
        g.beginPath();
        for (let px = 0; px <= w; px += 3) {
          const d = px - at, drift = Math.sin(px / 170 + i * 1.7 + time * .5) * 5 + Math.sin(px / 67 - i + time * .8) * 2;
          g.lineTo(px, base(i) + drift * (1 - .5 * up) - tall * (hump(d, wide) - .42 * hump(d - wide * 1.55, wide * .5) + .2 * hump(d - wide * 3.6, wide * 1.1)));
        }
        g.strokeStyle = '#ffe9df'; g.globalAlpha = .15; g.lineWidth = 1; g.stroke();
        if (up < .03 || !l.tier) return;
        // Bright around the pulse only, and held back over words, so a line never strikes through the text.
        const glow = g.createLinearGradient(at - wide * 6, 0, at + wide * 7, 0), c = COLOUR[l.tier];
        glow.addColorStop(0, c + '00'); glow.addColorStop(.3, c); glow.addColorStop(.7, c); glow.addColorStop(1, c + '00');
        g.strokeStyle = glow; g.globalAlpha = up * (quiet ? .4 : 1); g.lineWidth = 2.6; g.stroke();
      });
      g.globalAlpha = 1;
    };
    const aim = (k: number) => lines.forEach((l, i) => { lift[i] += ((l.id === live.current.hot ? 1 : 0) - lift[i]) * k; });
    const step = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
      x += (tx - x) * Math.min(1, dt * 10); speed *= Math.exp(-dt * 3); aim(Math.min(1, dt * 9)); draw();
      frame = requestAnimationFrame(step);
    };
    const run = () => { cancelAnimationFrame(frame); if (still.matches) { aim(1); draw(); } else if (seen) { last = performance.now(); frame = requestAnimationFrame(step); } };
    live.current.kick = () => { if (still.matches) run(); };
    const fit = () => {
      const r = Math.min(2, devicePixelRatio || 1), top = el.getBoundingClientRect(), left = paper.getBoundingClientRect().left - top.left; w = el.clientWidth; h = el.clientHeight;
      const beside = left > 200; // on a phone the report is below the words, so the lines share the space above it
      level = [...paper.querySelectorAll('li button')].map((b, i) => { const q = b.getBoundingClientRect(); return beside ? q.top + q.height / 2 - top.top : 90 + (paper.getBoundingClientRect().top - top.top - 110) * (i + .5) / lines.length; });
      rest = beside ? left - Math.max(46, w * .045) * 1.9 : w * .74;
      el.width = w * r; el.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); if (still.matches) run(); else draw(); };
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect(), nx = e.clientX - b.left, ny = e.clientY - b.top;
      if (y < 0) x = nx; else speed = Math.min(1, speed + Math.abs(nx - tx) / 260);
      tx = nx; y = ny;
      quiet = !!(e.target as Element).closest('h1,p,small,nav');
      if ((e.target as Element).closest('.paper')) { told = ''; tx = rest; return; } // the report's own rows answer there
      const i = lines.reduce((best, _, k) => Math.abs(base(k) - ny) < Math.abs(base(best) - ny) ? k : best, 0);
      if (lines[i].id !== told) { told = lines[i].id; live.current.onPoint(told); }
      if (still.matches) run();
    };
    const size = new ResizeObserver(fit), view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    fit(); size.observe(el); size.observe(paper); view.observe(el);
    box.addEventListener('pointermove', move); box.addEventListener('pointerdown', move); still.addEventListener('change', run);
    return () => { cancelAnimationFrame(frame); size.disconnect(); view.disconnect(); box.removeEventListener('pointermove', move); box.removeEventListener('pointerdown', move); still.removeEventListener('change', run); };
  }, [lines]);
  return <canvas ref={ref} className="signal" aria-hidden="true" />;
}
