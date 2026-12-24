import { addDays, iso, parse } from './dates';
import { isActive } from './meds';
import type { Data, Med } from './types';

/**
 * Dose reminders while Vitalis is open, also when it is locked.
 * The locked app has no key, so the clock times alone are kept outside the vault: no person, no medicine.
 */
export interface Slot { t: string; start: string; end?: string; /** the day on which everything at this time is already ticked */ done?: string }
const KEY = 'vitalis-remind', LATE = 60 * 60_000;
const at = (day: string, t: string) => { const d = parse(day), [h, m] = t.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); };
const around = (now: number) => { const d = iso(new Date(now)); return [addDays(d, -1), d]; };

export function slotsOf(d: Data, day: string): Slot[] {
  const all = new Map<string, Slot & { left: boolean }>();
  for (const m of d.meds) for (const t of m.times) {
    const k = `${t}|${m.start}|${m.end ?? ''}`, left = !d.taken[`${m.id}|${day}|${t}`], old = all.get(k);
    all.set(k, { t, start: m.start, end: m.end, left: left || !!old?.left });
  }
  return [...all.values()].map(({ left, ...s }) => left ? s : { ...s, done: day });
}
/** Is there a time after `from` and up to `to` that still has something to take? */
export const ringing = (slots: Slot[], from: number, to: number) => around(to).some(day => slots.some(s => {
  const w = at(day, s.t); return w > from && w <= to && s.start <= day && (!s.end || s.end >= day) && s.done !== day;
}));
export interface Dose { m: Med; t: string; key: string }
/** Everyone's doses from the last hour that are not ticked. Older ones are marked late on the main page. */
export const dueNow = (d: Data, now: number): Dose[] => around(now).flatMap(day => d.meds.filter(m => isActive(m, day)).flatMap(m => m.times.map(t => ({ m, t, key: `${m.id}|${day}|${t}`, w: at(day, t) }))))
  .filter(q => q.w <= now && now - q.w < LATE && !d.taken[q.key]).sort((a, b) => a.w - b.w).map(({ m, t, key }) => ({ m, t, key }));

/* ----- where the times are kept. The demo keeps its own in memory, so it never touches a real family's. ----- */
let demo: Slot[] | null = null, again: number[] = [];
const read = (): Slot[] | null => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return Array.isArray(v) ? v : null; } catch { return null; } };
export const isOn = (temporary: boolean) => (temporary ? demo : read()) !== null;
export function keep(slots: Slot[] | null, temporary: boolean) {
  if (temporary) { demo = slots; return; }
  try { if (slots) localStorage.setItem(KEY, JSON.stringify(slots)); else localStorage.removeItem(KEY); } catch { /* private window */ }
}
export const forgetDemo = () => { demo = null; again = []; };
export const askAgain = (minutes: number) => { again.push(Date.now() + minutes * 60_000); };
export function shouldRing(from: number, to: number) {
  const slots = [...read() ?? [], ...demo ?? []], late = again.some(w => w <= to); again = again.filter(w => w > to);
  // A dose put off and then ticked must stay quiet: a second reminder could mean a second dose.
  return ringing(slots, late ? to - LATE - 10 * 60_000 : from, to);
}

/** The phone's own notification. It names no medicine, because it can show on a locked screen. */
export async function notify(title: string, body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const o = { body, tag: 'vitalis-dose', renotify: true, icon: 'icon-192.png' } as NotificationOptions;
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) await reg.showNotification(title, o); else new Notification(title, o); } catch { /* the banner in the app still shows */ }
}
