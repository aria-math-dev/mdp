import { useEffect, useRef } from 'react';
import type { Tier } from '../core/labs';

export interface Line { id: string; tier: Tier | null; off: number }
const COLOUR: Record<Tier, string> = { ok: '#4cc07f', improve: '#ffab4a', urgent: '#ff6b68' };
const hump = (d: number, wide: number) => Math.exp(-((d / wide) ** 2));
/** One heartbeat, centred on 0: a small rise, the spike, a dip, a slow wave. */
const beat = (d: number, w: number) => .1 * hump(d + w * 2.1, w * .55) + hump(d, w * .3) - .3 * hump(d - w * .62, w * .24) + .24 * hump(d - w * 2.2, w * .85);

/** A report as living lines behind the opening: one per result, in the colour of its group. Each carries a pulse as tall as the
 *  result is far from healthy, so a healthy one runs nearly flat. The pointer lifts the lines near it, more the faster it moves,
 *  and the closest line says which result it is. A red glow trails the pointer and swells while it is pressed. */
export function Signal({ lines, hot, onPoint }: { lines: Line[]; hot: string; onPoint: (id: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), live = useRef({ hot, onPoint, kick: () => {} });
  live.current.hot = hot; live.current.onPoint = onPoint;
  useEffect(() => { live.current.kick(); }, [hot]);
  useEffect(() => {
    const el = ref.current!, box = el.parentElement!, g = el.getContext('2d'); if (!g) return;
    const still = matchMedia('(prefers-reduced-motion:reduce)'), lift = lines.map(() => 0);
    let w = 0, h = 0, frame = 0, seen = true, last = 0, time = 0, x = 0, y = -1, tx = 0, near = 0, speed = 0, told = '', gy = 0, glow = 0, held = 0, down = false;
    const base = (i: number) => h * (.13 + .8 * (i + .5) / lines.length);
    const draw = () => {
      g.clearRect(0, 0, w, h); g.lineJoin = 'round';
      if (glow > .01) {
        // Over the words it stops where they would get hard to read (4.5 to 1); on the open right side it burns brighter.
        const size = (w < 700 ? 190 : 340) * (.8 + .45 * held), red = g.createRadialGradient(x, gy, 0, x, gy, size), free = w < 700 ? 0 : Math.min(1, Math.max(0, (x / w - .6) / .15)), a = glow * (.52 + .06 * held + free * (.24 + .15 * held));
        for (const [at, k] of [[0, 1], [.25, .78], [.5, .4], [.75, .12], [1, 0]]) red.addColorStop(at, `rgba(${214 + Math.round(26 * free)},24,44,${(a * k).toFixed(3)})`);
        g.fillStyle = red; g.fillRect(x - size, gy - size, size * 2, size * 2);
      }
      const small = w < 700, wide = small ? 26 : 38, reach = small ? 110 : 210, gap = h / lines.length;
      lines.forEach((l, i) => {
        const up = lift[i], tall = gap * (.24 + 1.5 * l.off), pass = w + wide * 16;
        // Where this line's own pulse is now. Standing still, it waits on the open right side.
        const at = still.matches ? w * (.7 + .035 * (i % 4)) : (time * (small ? 95 : 150) + i * pass * .37) % pass - wide * 8;
        const close = y < 0 ? 0 : hump(base(i) - y, gap * 1.9) * near, push = close * (54 + 250 * speed) * (.4 + .6 * l.off);
        const c = l.tier ? COLOUR[l.tier] : '#bfadab';
        g.beginPath();
        for (let px = 0; px <= w + 3; px += 3) {
          const drift = Math.sin(px / 190 + i * 1.7 + time * .45) * 6 + Math.sin(px / 73 - i + time * .8) * 2.4, d = px - x;
          g.lineTo(px, base(i) + drift - tall * beat(px - at, wide) - push * hump(d, reach) * Math.cos(d / (reach * .42)));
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
      x += (tx - x) * Math.min(1, dt * 9); near += ((y < 0 ? 0 : 1) - near) * Math.min(1, dt * 5);
      if (y >= 0) gy += (y - gy) * Math.min(1, dt * 9); glow += ((y < 0 ? 0 : 1) - glow) * Math.min(1, dt * (y < 0 ? 2 : 6)); held += ((down ? 1 : 0) - held) * Math.min(1, dt * 7); speed *= Math.exp(-dt * 2.2); aim(Math.min(1, dt * 8)); draw();
      frame = requestAnimationFrame(step);
    };
    const run = () => { cancelAnimationFrame(frame); if (still.matches) { aim(1); draw(); } else if (seen) { last = performance.now(); frame = requestAnimationFrame(step); } };
    live.current.kick = () => { if (still.matches) run(); };
    const fit = () => { const r = Math.min(2, devicePixelRatio || 1); w = el.clientWidth; h = el.clientHeight; el.width = w * r; el.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); if (still.matches) run(); else draw(); };
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect(), nx = e.clientX - b.left, ny = e.clientY - b.top;
      if (y < 0) { if (glow < .05) { x = nx; gy = ny; } } else speed = Math.min(1, speed + Math.hypot(nx - tx, ny - y) / 420);
      tx = nx; y = ny;
      const i = lines.reduce((best, _, k) => Math.abs(base(k) - ny) < Math.abs(base(best) - ny) ? k : best, 0);
      if (lines[i].id !== told) { told = lines[i].id; live.current.onPoint(told); }
    };
    const press = (e: PointerEvent) => { down = true; move(e); }, up = () => { down = false; }, leave = () => { y = -1; down = false; };
    const size = new ResizeObserver(fit), view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    fit(); size.observe(el); view.observe(el);
    box.addEventListener('pointermove', move); box.addEventListener('pointerdown', press); addEventListener('pointerup', up); addEventListener('pointercancel', leave); box.addEventListener('pointerleave', leave); still.addEventListener('change', run);
    return () => { cancelAnimationFrame(frame); size.disconnect(); view.disconnect(); box.removeEventListener('pointermove', move); box.removeEventListener('pointerdown', press); removeEventListener('pointerup', up); removeEventListener('pointercancel', leave); box.removeEventListener('pointerleave', leave); still.removeEventListener('change', run); };
  }, [lines]);
  return <canvas ref={ref} className="signal" aria-hidden="true" />;
}
