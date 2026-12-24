import { expect, test } from 'vitest';
import { drift, healthyRange, judge, place, TESTS } from '../src/core/labs';

const adult = { sex: 'M' as const, dob: '1980-01-01', conditions: [] }, on = '2026-12-01';

test('the bar never disagrees with the verdict', () => {
  for (const t of TESTS) for (const sex of ['M', 'F'] as const) for (let i = 0; i <= 200; i++) {
    const [a, b] = t.plausible, value = a + (b - a) * (i / 200) ** 3, r = { test: t.id, value }, p = { ...adult, sex };
    const bar = place(value, healthyRange(r, p, on)), v = judge(r, p, on);
    if (!bar) continue;
    const inside = bar.at >= bar.from && bar.at <= bar.to;
    if (v.tier === 'ok') expect(inside, `${t.id} ${value}`).toBe(true);
    else expect(v.dir === 'lo' ? bar.at < bar.from : bar.at > bar.to, `${t.id} ${value}`).toBe(true);
  }
});
test('the stricter printed range wins, and a child without one gets no bar', () => {
  const k = { test: 'k', value: 5 };
  const id = TESTS.find(t => /potassium/i.test(t.name[0]))!.id;
  expect(healthyRange({ ...k, test: id, refHi: 4.8 }, adult, on)[1]).toBe(4.8);
  expect(judge({ ...k, test: id, refHi: 4.8 }, adult, on).tier).toBe('improve');
  expect(place(5, healthyRange({ ...k, test: id }, { ...adult, dob: '2020-01-01' }, on))).toBeNull();
});

test('says which way a result is moving, against the healthy range', () => {
  expect(drift(7.6, 7.1, [null, 5.6])).toBe('closer');
  expect(drift(4.9, 6.1, [3.5, 5.1])).toBe('further');
  expect(drift(8, 5.5, [null, 5.6])).toBe('nowGood');
  expect(drift(5.2, 5.5, [null, 5.6])).toBe('stillGood');
  expect(drift(200, 202, [null, 99])).toBe('same');
  expect(drift(10, 11.4, [13, 17])).toBe('closer');
  expect(drift(5.6, 5.7, [null, 5.6])).toBe('further');
  expect(drift(3, 6, [3.5, 5.1])).toBe('further');
  expect(drift(1, 2, [null, null])).toBe(null);
});
