import { expect, it } from 'vitest';
import { checkDrug, DRUG, DRUGS, findDrug, pairAlert } from '../src/core/meds';
import { label } from '../src/core/labels';
import { sampleData } from '../src/core/sample';
import type { Profile } from '../src/core/types';
import { STUDIES } from '../src/core/studies';
import { MORE_STUDIES } from '../src/core/studies-more';
import { isDate } from '../src/core/dates';
import { FIRST_TEN, REVIEWED } from '../src/core/reviewed';
import { ageRows, ILLNESS, WORKS } from '../src/core/works';

it('explains every medicine and no other', () => expect(Object.keys(WORKS).sort()).toEqual(DRUGS.map(d => d.id).sort()));
it('covers every age once, and agrees with the safety check', () => {
  for (const d of DRUGS) for (let age = 0; age < 100; age++) {
    const hit = ageRows(d).filter(r => age >= r.from && (r.to == null || age < r.to));
    expect(hit, `${d.id} ${age}`).toHaveLength(1);
    if (d.minAge && age < d.minAge) expect(hit[0].level).toBe('stop');
    if (age >= 65 && d.elder) expect(hit[0].level).toBe(d.elder.level);
  }
});
it('covers at least 100 medicines and 20 illnesses, each with a medicine', () => {
  expect(DRUGS.length).toBeGreaterThanOrEqual(100); expect(new Set(DRUGS.map(d => d.id)).size).toBe(DRUGS.length);
  for (const k of Object.keys(ILLNESS)) expect(DRUGS.some(d => WORKS[d.id].for.includes(k as never)), k).toBe(true);
  for (const d of DRUGS) { expect(WORKS[d.id].for.length, d.id).toBeGreaterThan(0); expect(WORKS[d.id].acts.length, d.id).toBeGreaterThan(0); }
});
it('writes every medicine in all three languages', () => {
  for (const d of DRUGS) for (const l of [d.name, d.use, d.effects, d.skip, d.after, WORKS[d.id].how, ...(d.elder ? [d.elder.why] : [])]) {
    expect(l).toHaveLength(3); expect(l[1], d.id).toMatch(/[\u0900-\u097f]/); expect(l[2], d.id).toMatch(/[\u0b80-\u0bff]/);
    expect(l[1], d.id).not.toMatch(/[\u0b80-\u0bff]/); expect(l[2], d.id).not.toMatch(/[\u0900-\u0963]/);
  }
});
it('finds each medicine by each of its names', () => { for (const d of DRUGS) for (const n of d.names) expect(findDrug(n)?.id, n).toBe(d.id); });
it('links every medicine to a study or an official label', () => { for (const d of DRUGS) expect(!!STUDIES[d.id] || !!label(d.id), d.id).toBe(true); });
it('stops the dangerous pairs and cases named on the labels', () => {
  const stop: [string, string][] = [['artemether', 'rifampicin'], ['tamoxifen', 'warfarin'], ['methotrexate', 'ibuprofen'], ['methotrexate', 'cotrimoxazole'], ['lithium', 'ramipril'], ['lithium', 'naproxen'], ['morphine', 'clonazepam'], ['rifampicin', 'apixaban'], ['dolutegravir', 'rifampicin'], ['apixaban', 'warfarin'], ['ramipril', 'telmisartan'], ['levodopa', 'risperidone'], ['cotrimoxazole', 'spironolactone'], ['fluoxetine', 'tamoxifen']];
  for (const [a, b] of stop) expect(pairAlert(DRUG[a], DRUG[b])?.level, `${a} ${b}`).toBe('stop');
  for (const [a, b] of [['omeprazole', 'clopidogrel'], ['digoxin', 'furosemide'], ['iron', 'levothyroxine'], ['sertraline', 'tramadol'], ['amiodarone', 'metoprolol'], ['glimepiride', 'atenolol']]) expect(pairAlert(DRUG[a], DRUG[b])?.level, `${a} ${b}`).toBe('care');
  const p = (o: object) => ({ ...sampleData().profiles[0], dob: '1990-01-01', allergies: [], conditions: [], ...o }) as Profile, has = (id: string, o: object) => checkDrug(DRUG[id], p(o), [], []).map(a => `${a.kind}:${a.level}`);
  expect(has('cotrimoxazole', { allergies: ['sulfa'] })).toContain('allergy:stop'); expect(has('hydrochlorothiazide', { allergies: ['sulfa'] })).toContain('allergy:stop'); expect(has('cefixime', { allergies: ['penicillin'] })).toContain('allergy:care');
  for (const id of ['metoprolol', 'timolol', 'propranolol', 'carvedilol']) expect(has(id, { conditions: ['asthma'] })).toContain('condition:stop');
  for (const id of ['valproate', 'methotrexate', 'ramipril', 'losartan', 'rosuvastatin', 'finasteride', 'imatinib', 'primaquine', 'doxycycline']) expect(has(id, { conditions: ['pregnant'] }), id).toContain('condition:stop');
  expect(has('sumatriptan', { conditions: ['heart'] })).toContain('condition:stop'); expect(has('pioglitazone', { conditions: ['heartFailure'] })).toContain('condition:stop');
});
it('gives every medicine a main finding and a harm or limit, each with a link', () => {
  expect(Object.keys(STUDIES).sort()).toEqual(DRUGS.map(d => d.id).sort());
  for (const [id, list] of Object.entries(STUDIES)) {
    expect(list.length, id).toBeGreaterThanOrEqual(2);
    expect(list.some(s => s.found !== 'harms') && list.slice(1).some(s => s.found !== 'helps'), id).toBe(true);
    for (const s of list) { expect(s.url).toMatch(/^https:\/\/(pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/|dailymed\.nlm\.nih\.gov\/|www\.fda\.gov\/)/); expect(s.say.every(q => q.length > 20)).toBe(true); expect(s.say[1], id).toMatch(/[\u0900-\u097f]/); expect(s.say[2], id).toMatch(/[\u0b80-\u0bff]/); }
  }
});
it('says the same figures in all three languages', () => {
  const figures = (q: string) => (q.match(/\d+(?:[.,]\d+)*/g) ?? []).sort().join(' ');
  for (const [id, list] of Object.entries(MORE_STUDIES)) for (const s of list) for (const k of [1, 2]) expect(figures(s.say[k]), `${id}: ${s.say[0]}`).toBe(figures(s.say[0]));
});

it('only real medicines are marked as reviewed, with a real date', () => {
  expect(new Set(FIRST_TEN).size).toBe(10);
  for (const id of [...FIRST_TEN, ...Object.keys(REVIEWED)]) expect(DRUG[id], id).toBeTruthy();
  for (const r of Object.values(REVIEWED)) expect(isDate(r.on)).toBe(true);
});
