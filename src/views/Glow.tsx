import { useEffect, useRef, type ReactNode } from 'react';

/** A list whose cards share one red glow: it trails the pointer from card to card and grows while it is pressed. */
export function Glow({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = ref.current!, still = matchMedia('(prefers-reduced-motion:reduce)');
    let frame = 0, last = 0, x = 0, y = 0, tx = 0, ty = 0, on = false, down = false, glow = 0, held = 0;
    const step = (now: number) => {
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000)), ease = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, dt * k); last = now;
      x = ease(x, tx, 10); y = ease(y, ty, 10); glow = ease(glow, +on, on ? 7 : 3); held = ease(held, +down, 7);
      const box = el.getBoundingClientRect();
      for (const card of el.children as Iterable<HTMLElement> & HTMLCollection) {
        const c = card.getBoundingClientRect(), s = card.style;
        s.setProperty('--gx', `${x - (c.left - box.left)}px`); s.setProperty('--gy', `${y - (c.top - box.top)}px`); s.setProperty('--glow', glow.toFixed(3)); s.setProperty('--held', held.toFixed(3));
      }
      const resting = !on && glow < .005 || on && Math.hypot(tx - x, ty - y) < .3 && glow > .995 && Math.abs(held - +down) < .005;
      frame = resting ? 0 : requestAnimationFrame(step);
    };
    const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };
    const move = (e: PointerEvent) => {
      if (still.matches) return;
      const b = el.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top;
      if (glow < .05) { x = tx; y = ty; }
      on = true; wake();
    };
    const press = (e: PointerEvent) => { down = true; move(e); }, up = () => { down = false; wake(); }, leave = () => { on = down = false; wake(); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerdown', press); el.addEventListener('pointerleave', leave); addEventListener('pointerup', up); addEventListener('pointercancel', leave);
    return () => { cancelAnimationFrame(frame); el.removeEventListener('pointermove', move); el.removeEventListener('pointerdown', press); el.removeEventListener('pointerleave', leave); removeEventListener('pointerup', up); removeEventListener('pointercancel', leave); };
  }, []);
  return <ul ref={ref} className={className}>{children}</ul>;
}
