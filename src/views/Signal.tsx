import { useEffect, useRef } from 'react';
import type { Tier } from '../core/labs';

export interface Line { id: string; tier: Tier | null; off: number }
const COLOUR: Record<Tier, string> = { ok: '#4cc07f', improve: '#ffab4a', urgent: '#ff6b68' };
const hump = (d: number, wide: number) => Math.exp(-((d / wide) ** 2));
/** One heartbeat, centred on 0: a small rise, the spike, a dip, a slow wave. */
const beat = (d: number, w: number) => .1 * hump(d + w * 2.1, w * .55) + hump(d, w * .3) - .3 * hump(d - w * .62, w * .24) + .24 * hump(d - w * 2.2, w * .85);

/** A report as living lines behind the opening: one per result, in the colour of its group. Each carries a pulse as tall as the
 *  result is far from healthy, so a healthy one runs nearly flat. The pointer lifts the lines near it, more the faster it moves,
 *  and the closest line says which result it is. */
export function Signal({ lines, hot, onPoint }: { lines: Line[]; hot: string; onPoint: (id: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), live = useRef({ hot, onPoint, kick: () => {} });
  live.current.hot = hot; live.current.onPoint = onPoint;
  useEffect(() => { live.current.kick(); }, [hot]);
  useEffect(() => {
    const el = ref.current!, box = el.parentElement!, g = el.getContext('2d'); if (!g) return;
    const still = matchMedia('(prefers-reduced-motion:reduce)'), lift = lines.map(() => 0);
    let w = 0, h = 0, frame = 0, seen = true, last = 0, time = 0, x = 0, y = -1, tx = 0, near = 0, speed = 0, told = '';
    const base = (i: number) => h * (.13 + .8 * (i + .5) / lines.length);
    const draw = () => {
      g.clearRect(0, 0, w, h); g.lineJoin = 'round';
      const small = w < 700, wide = small ? 26 : 38, reach = small ? 120 : 230, gap = h / lines.length, unit = Math.max(gap, h / 11);
      lines.forEach((l, i) => {
        const up = lift[i], tall = unit * (.2 + 1.35 * l.off), pass = w + wide * 16;
        // Where this line's own pulse is now. Standing still, it waits on the open right side.
        const at = still.matches ? w * (.7 + .035 * (i % 4)) : (time * (small ? 95 : 150) + i * pass * .37) % pass - wide * 8;
        const close = y < 0 ? 0 : hump(base(i) - y, h * .2) * near, push = close * (46 + 215 * speed) * (.45 + .55 * l.off);
        const c = l.tier ? COLOUR[l.tier] : '#bfadab';
        g.beginPath();
        for (let px = 0; px <= w + 3; px += 3) {
          const drift = Math.sin(px / 190 + i * 1.7 + time * .45) * 6 + Math.sin(px / 73 - i + time * .8) * 2.4, d = px - x;
          g.lineTo(px, base(i) + drift - tall * beat(px - at, wide) - push * (hump(d, reach) * Math.cos(d / (reach * .36) + i * .5) + .3 * hump(d + reach * 1.9, reach * 1.3) * Math.cos(d / (reach * .3) - i * .8)));
        }
        // Held back behind the words on the left, open on the right.
        const ink = g.createLinearGradient(0, 0, w, 0), full = .42 + .34 * l.off + .3 * up;
        const a = (v: number) => c + Math.round(255 * Math.min(1, Math.max(0, v))).toString(16).padStart(2, '0');
        ink.addColorStop(0, a(full * (small ? .34 : .4))); ink.addColorStop(small ? .5 : .42, a(full * (small ? .34 : .45))); ink.addColorStop(small ? 1 : .66, a(full * (small ? .6 : 1))); ink.addColorStop(1, a(full * (small ? .6 : 1)));
        g.strokeStyle = ink;
        if (l.off || up > .05) { g.globalAlpha = .16 + .16 * up; g.lineWidth = 9; g.stroke(); }
        g.globalAlpha = 1; g.lineWidth = 1.7 + 1.1 * up; g.stroke();
      });
    };
    const aim = (k: number) => lines.forEach((l, i) => { lift[i] += ((l.id === live.current.hot ? 1 : 0) - lift[i]) * k; });
    const step = (now: number) => {
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; time += dt;
      x += (tx - x) * Math.min(1, dt * 9); near += ((y < 0 ? 0 : 1) - near) * Math.min(1, dt * 5); speed *= Math.exp(-dt * 2.2); aim(Math.min(1, dt * 8)); draw();
      frame = requestAnimationFrame(step);
    };
    const run = () => { cancelAnimationFrame(frame); if (still.matches) { aim(1); draw(); } else if (seen) { last = performance.now(); frame = requestAnimationFrame(step); } };
    live.current.kick = () => { if (still.matches) run(); };
    const fit = () => { const r = Math.min(2, devicePixelRatio || 1); w = el.clientWidth; h = el.clientHeight; el.width = w * r; el.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); if (still.matches) run(); else draw(); };
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect(), nx = e.clientX - b.left, ny = e.clientY - b.top;
      if (y < 0) x = nx; else speed = Math.min(1, speed + Math.hypot(nx - tx, ny - y) / 420);
      tx = nx; y = ny;
      const i = lines.reduce((best, _, k) => Math.abs(base(k) - ny) < Math.abs(base(best) - ny) ? k : best, 0);
      if (lines[i].id !== told) { told = lines[i].id; live.current.onPoint(told); }
    };
    const leave = () => { y = -1; };
    const size = new ResizeObserver(fit), view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    fit(); size.observe(el); view.observe(el);
    box.addEventListener('pointermove', move); box.addEventListener('pointerdown', move); box.addEventListener('pointerleave', leave); still.addEventListener('change', run);
    return () => { cancelAnimationFrame(frame); size.disconnect(); view.disconnect(); box.removeEventListener('pointermove', move); box.removeEventListener('pointerdown', move); box.removeEventListener('pointerleave', leave); still.removeEventListener('change', run); };
  }, [lines]);
  return <canvas ref={ref} className="signal" aria-hidden="true" />;
}
