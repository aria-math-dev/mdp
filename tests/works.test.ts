import { expect, it } from 'vitest';
import { DRUGS } from '../src/core/meds';
import { STUDIES } from '../src/core/studies';
import { ageRows, WORKS } from '../src/core/works';

it('explains every medicine and no other', () => expect(Object.keys(WORKS).sort()).toEqual(DRUGS.map(d => d.id).sort()));
it('covers every age once, and agrees with the safety check', () => {
  for (const d of DRUGS) for (let age = 0; age < 100; age++) {
    const hit = ageRows(d).filter(r => age >= r.from && (r.to == null || age < r.to));
    expect(hit, `${d.id} ${age}`).toHaveLength(1);
    if (d.minAge && age < d.minAge) expect(hit[0].level).toBe('stop');
    if (age >= 65 && d.elder) expect(hit[0].level).toBe(d.elder.level);
  }
});
it('gives every medicine a benefit finding and a harm, each with a link', () => {
  expect(Object.keys(STUDIES).sort()).toEqual(DRUGS.map(d => d.id).sort());
  for (const [id, list] of Object.entries(STUDIES)) {
    expect(list.some(s => s.found !== 'harms') && list.some(s => s.found === 'harms'), id).toBe(true);
    for (const s of list) { expect(s.url).toMatch(/^https:\/\/(pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/|dailymed\.nlm\.nih\.gov\/|www\.fda\.gov\/)/); expect(s.say.every(q => q.length > 20)).toBe(true); }
  }
});
