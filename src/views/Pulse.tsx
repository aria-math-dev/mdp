import { useEffect, useRef } from 'react';

const bump = (u: number, at: number, wide: number) => Math.exp(-(((u - at) / wide) ** 2));
/** One heartbeat over 0..1: the small wave, the spike, the recovery. */
const beat = (u: number) => .13 * bump(u, .3, .035) - .16 * bump(u, .415, .011) + bump(u, .45, .015) - .3 * bump(u, .487, .013) + .24 * bump(u, .68, .055);
const ROWS = 9, STRONG: Record<number, string> = { 2: '--ok', 4: '--improve', 6: '--urgent' };

/** Heartbeat traces behind the opening. They beat harder where the pointer or finger moves, and quietly by themselves. */
export function Pulse() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!, box = el.parentElement!, g = el.getContext('2d'); if (!g) return;
    const still = matchMedia('(prefers-reduced-motion:reduce)'), dark = matchMedia('(prefers-color-scheme:dark)');
    let w = 0, h = 0, ink: string[] = [], frame = 0, seen = true, last = 0, time = 0;
    let px = 0, py = 0, tx = 0, ty = 0, force = 0;
    const draw = () => {
      g.clearRect(0, 0, w, h);
      const period = Math.max(300, Math.min(560, w * .36)), gap = h / ROWS, reach = Math.max(130, w * .13);
      // A quiet beat crosses the page by itself, so phones and idle screens are alive too.
      const roam = still.matches ? w * .76 : ((time * 150) % (w + reach * 4)) - reach * 2;
      for (let r = 0; r < ROWS; r++) {
        const strong = r in STRONG, y0 = gap * (r + .62), shift = (r * .37) % 1;
        const near = Math.exp(-(((y0 - py - h * .08) / (h * .26)) ** 2)) * force;
        g.beginPath();
        for (let x = -4; x <= w + 4; x += 2) {
          const u = (((x - time * 34) / period + shift) % 1 + 1) % 1;
          const size = 20 + (strong ? 58 : 20) * Math.exp(-(((x - roam - r * 26) / reach) ** 2));
          const here = Math.exp(-(((x - px) / (reach * 1.5)) ** 2)) * near;
          // The large beat lands on the pointer itself; the row's own rhythm steps back for it.
          g.lineTo(x, y0 - beat(u) * size * (1 - here) - beat((x - px - (r % 3 - 1) * 26) / (reach * 2.6) + .45) * (strong ? 210 : 120) * near);
        }
        g.strokeStyle = ink[r]; g.lineJoin = 'round';
        if (strong) { g.globalAlpha = .13; g.lineWidth = 8; g.stroke(); }
        g.globalAlpha = strong ? .85 : .2 + .3 * near; g.lineWidth = strong ? 2 : 1.25; g.stroke();
      }
      g.globalAlpha = 1;
    };
    const step = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
      px += (tx - px) * Math.min(1, dt * 9); py += (ty - py) * Math.min(1, dt * 9); force *= Math.exp(-dt * .9);
      draw(); frame = requestAnimationFrame(step);
    };
    const run = () => { cancelAnimationFrame(frame); if (still.matches) draw(); else if (seen) { last = performance.now(); frame = requestAnimationFrame(step); } };
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), css = getComputedStyle(el);
      w = el.clientWidth; h = el.clientHeight; el.width = w * dpr; el.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Canvas cannot read light-dark(), so let the browser resolve each colour first.
      ink = Array.from({ length: ROWS }, (_, r) => { el.style.color = `var(${STRONG[r] ?? '--brand'})`; return css.color; });
      draw();
    };
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (force < .05) { px = x; py = y; }
      force = Math.min(1, force + Math.hypot(x - tx, y - ty) / 260); tx = x; ty = y;
    };
    const size = new ResizeObserver(fit), view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    fit(); size.observe(el); view.observe(el);
    box.addEventListener('pointermove', move); box.addEventListener('pointerdown', move);
    still.addEventListener('change', run); dark.addEventListener('change', fit);
    return () => { cancelAnimationFrame(frame); size.disconnect(); view.disconnect(); box.removeEventListener('pointermove', move); box.removeEventListener('pointerdown', move); still.removeEventListener('change', run); dark.removeEventListener('change', fit); };
  }, []);
  return <canvas ref={ref} className="traces" aria-hidden="true" />;
}
