import { describe, expect, it, vi } from 'vitest';
import { BRANDS, maybeTwo } from '../src/core/brands';
import { DRUG, DRUGS, findDrug } from '../src/core/meds';
import { askAgain, dueNow, forgetDemo, keep, ringing, shouldRing, slotsOf } from '../src/core/remind';
import { wantsBackup } from '../src/core/backup';
import { sampleData } from '../src/core/sample';
import { calendarKey, ics } from '../src/core/calendar';
import { mayForget } from '../src/core/device';
import { PRIVACY } from '../src/core/privacy';
import { iso } from '../src/core/dates';

describe('brands', () => {
  it('belong to a known medicine and to one only', () => {
    for (const [id, list] of Object.entries(BRANDS)) for (const b of list) { expect(DRUG[id], id).toBeTruthy(); expect(DRUGS.filter(d => d.names.includes(b)).map(d => d.id)).toEqual([id]); }
  });
  it('a second medicine in the name is noticed', () => {
    for (const n of ['Tazloc-AM', 'Losar H', 'Repace AF', 'Clopitab-A 75', 'Mahacef CV 200', 'Oxra S 10/100', 'Glycomet GP 1', 'Combiflam', 'Augmentin 625 Duo', 'Mahacef-XL 200', 'Pan 40 D']) expect(maybeTwo(n, findDrug(n)!.names), n).toBe(true);
    for (const n of ['Tazloc 40', 'Losar 50 mg tablet', 'Losartan potassium', 'Met XL 50', 'Ondem MD 4', 'Metformin SR 500', 'Metoprolol succinate', 'Dolo 650', 'Levera XR 500', 'Thyroxine', 'Isosorbide mononitrate']) expect(maybeTwo(n, findDrug(n)!.names), n).toBe(false);
  });
});

describe('reminders', () => {
  const d = sampleData(), day = iso(new Date()), when = (h: number, m: number, s = 0) => { const q = new Date(); q.setHours(h, m, s, 0); return q.getTime(); };
  it('store clock times only', () => { expect(JSON.stringify(slotsOf(d, day))).not.toMatch(/metformin|raghav|p1|m1/i); });
  it('ring once, at the minute, and not when ticked', () => {
    const s = slotsOf({ ...d, taken: {} }, day);
    expect(ringing(s, when(8, 29, 50), when(8, 30, 5))).toBe(true); expect(ringing(s, when(8, 30, 5), when(8, 30, 20))).toBe(false); expect(ringing(s, when(10, 0), when(10, 1))).toBe(false);
    const m = d.meds.filter(q => q.times.includes('08:30')), taken = Object.fromEntries(m.map(q => [`${q.id}|${day}|08:30`, true as const]));
    expect(ringing(slotsOf({ ...d, taken }, day), when(8, 29, 50), when(8, 30, 5))).toBe(false);
  });
  it('a dose before midnight is still due just after it', () => {
    const q = new Date(); q.setHours(0, 10, 0, 0); const y = new Date(q); y.setDate(y.getDate() - 1);
    const late = { ...d, taken: {}, meds: [{ ...d.meds[0], times: ['23:50'], start: '2020-01-01', end: undefined }] };
    expect(dueNow(late, q.getTime()).map(x => x.key)).toEqual([`${d.meds[0].id}|${iso(y)}|23:50`]);
  });
  it('put off, then ticked: no second reminder', () => {
    const m = { ...d.meds[0], times: ['08:30'], start: '2020-01-01', end: undefined }, one = { ...d, meds: [m], taken: {} }, k = `${m.id}|${day}|08:30`;
    vi.useFakeTimers(); vi.setSystemTime(when(8, 31));
    keep(slotsOf(one, day), true); askAgain(10); expect(shouldRing(when(8, 41), when(8, 41, 15))).toBe(true);
    askAgain(10); keep(slotsOf({ ...one, taken: { [k]: true } }, day), true); expect(shouldRing(when(8, 41), when(8, 41, 15))).toBe(false);
    forgetDemo(); vi.useRealTimers();
  });
  it('a finished course stays quiet', () => { expect(ringing([{ t: '08:00', start: '2020-01-01', end: '2020-01-05' }], when(7, 59), when(8, 1))).toBe(false); });
});

it('asks for a backup only when there is something to lose', () => {
  expect(wantsBackup({}, false, '2026-05-01')).toBe(false); expect(wantsBackup({}, true, '2026-05-01')).toBe(true);
  expect(wantsBackup({ later: '2026-05-08' }, true, '2026-05-07')).toBe(false); expect(wantsBackup({ later: '2026-05-08' }, true, '2026-05-08')).toBe(true);
  expect(wantsBackup({ saved: '2026-04-01' }, true, '2026-06-01')).toBe(false); expect(wantsBackup({ saved: '2026-04-01', changed: true }, true, '2026-04-30')).toBe(false); expect(wantsBackup({ saved: '2026-04-01', changed: true }, true, '2026-05-01')).toBe(true);
});

it('the privacy page is complete in three languages', () => { for (const s of PRIVACY) for (const l of [s.h, ...s.p]) { expect(l).toHaveLength(3); expect(l[1]).toMatch(/[\u0900-\u097f]/); expect(l[2]).toMatch(/[\u0b80-\u0bff]/); } });

it('the same alarms added twice are the same alarms', () => {
  const ids = (s: string) => s.match(/UID:.*/g), m = sampleData().meds, a = ics(m, 'x');
  expect(ids(a)).toEqual(ids(ics(m, 'x'))); expect(new Set(ids(a)).size).toBe(ids(a)!.length);
  expect(calendarKey(m)).toBe(calendarKey([...m].reverse())); expect(calendarKey(m.slice(1))).not.toBe(calendarKey(m)); expect(calendarKey(m)).not.toMatch(/metformin/i);
});
it('only Apple browsers outside the home screen may forget', () => {
  const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', droid = 'Mozilla/5.0 (Linux; Android 15; Pixel 7)';
  expect(mayForget(phone, 5, false)).toBe(true); expect(mayForget(phone, 5, true)).toBe(false); expect(mayForget(mac, 5, false)).toBe(true); expect(mayForget(mac, 0, false)).toBe(false); expect(mayForget(droid, 5, false)).toBe(false);
});
