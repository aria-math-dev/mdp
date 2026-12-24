import { expect, test } from 'vitest';
import { healthyRange, judge, place, TESTS } from '../src/core/labs';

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
