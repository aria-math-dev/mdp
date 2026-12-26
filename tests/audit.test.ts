import { afterEach, expect, it, vi } from 'vitest';
import { extract, extractResults } from '../src/core/extract';
import { card } from '../src/core/emergency';
import { today } from '../src/core/dates';
import { checkDrug, DRUG, findDrug, noteLeft } from '../src/core/meds';
import { judge, TESTS, worst } from '../src/core/labs';
import { claim, release } from '../src/core/vault';
import { sampleData } from '../src/core/sample';

const val = (s: string) => Object.fromEntries(extractResults(s).map(r => [r.test, r.value]));
it('reads tests whose name only contains the letters of "ratio"', () => {
  expect(val('Estimated Glomerular Filtration Rate 25 mL/min/1.73m2')).toEqual({ egfr: 25 });
  expect(val('Oxygen Saturation 88 %\nSodium concentration 118 mmol/L')).toEqual({ spo2: 88, na: 118 });
  expect(val('LDL/HDL Ratio 3.1\nAlbumin/Creatinine Ratio: 40 mg/g')).toEqual({});
});
it('the 3 of "3rd generation" is not the result', () => {
  for (const s of ['TSH 3rd Generation 8.4 uIU/mL 0.4 - 4.5', 'TSH (3rd Generation) 8.4 uIU/mL', 'TSH - 3rd Gen. 8.4 uIU/mL']) expect(val(s), s).toEqual({ tsh: 8.4 });
});

const base = { ...sampleData().profiles[0], allergies: [], conditions: [], allergyNote: '', dob: '1985-01-01' };
const med = (name: string) => ({ id: name, profileId: base.id, drug: findDrug(name)?.id, name, dose: '', times: [], food: 'any' as const, start: today() });
it('a longer brand name is not taken for a shorter one', () => {
  expect(findDrug('Dolonex')).toBeUndefined(); expect(extract('Tab Dolonex 20').drugs).toEqual([]);
  for (const n of ['Dolo 650', 'Dolo650', 'Dolo-650']) expect(findDrug(n)?.id, n).toBe('paracetamol');
});
it('the emergency card keeps the name that was typed', () => {
  const meds = (n: string) => card(base, [med(n)]).meds;
  expect(meds('Dolonex')).toBe('Dolonex'); expect(meds('Telma H')).toBe('Telma H');
  expect(meds('Dolo 650')).toBe('Dolo 650 (Paracetamol)'); expect(meds('Paracetamol 500')).toBe('Paracetamol 500');
  expect(card(base, [{ ...med('Dolonex'), drug: 'paracetamol' }]).meds).toBe('Dolonex'); // saved before the match was put right
});

it('checks an allergy that was typed, not ticked', () => {
  const hit = (drug: string, allergyNote: string) => checkDrug(DRUG[drug], { ...base, allergyNote }, [], []).some(a => a.kind === 'allergy' && a.level === 'stop');
  expect(hit('ibuprofen', 'ibuprofen')).toBe(true); expect(hit('diclofenac', 'Brufen - rash')).toBe(true); expect(hit('ibuprofen', DRUG.ibuprofen.name[1])).toBe(true);
  expect(hit('amoxicillin', 'Penicillin')).toBe(true); expect(hit('cotrimoxazole', 'sulpha drugs')).toBe(true); expect(hit('paracetamol', 'paracetamol')).toBe(true);
  expect(hit('paracetamol', 'ibuprofen')).toBe(false); expect(hit('ibuprofen', '')).toBe(false); expect(hit('ibuprofen', 'peanuts')).toBe(false);
});
it('says which part of the note it could not check', () => { expect(noteLeft('Ibuprofen, peanuts and dust')).toBe('peanuts, dust'); expect(noteLeft('sulfa')).toBe(''); expect(noteLeft('')).toBe(''); });

it('half a printed range never clears a child or a pregnancy', () => {
  const on = '2026-01-01', child = { sex: 'F' as const, dob: '2020-01-01', conditions: [] }, mother = { sex: 'F' as const, dob: '1995-01-01', conditions: ['pregnant' as const] };
  const tier = (test: string, value: number, ref: object, p: Parameters<typeof judge>[1] = child) => judge({ test, value, ...ref }, p, on).tier;
  for (const p of [child, mother]) {
    expect(tier('hb', 9, { refHi: 14 }, p)).toBeNull(); expect(tier('creat', 2.5, { refLo: .3 }, p)).toBeNull();
    expect(tier('hb', 12, { refLo: 11, refHi: 14 }, p)).toBe('ok'); expect(tier('hb', 9, { refLo: 11 }, p)).toBe('improve'); // the side that is known still counts
    expect(tier('ldl', 90, { refHi: 110 }, p)).toBe('ok'); expect(tier('hdl', 60, { refLo: 45 }, p)).toBe('ok'); // only one side matters here
  }
  for (const t of TESTS) if (t.lo && t.hi) for (const ref of [{ refLo: t.plausible[0] }, { refHi: t.plausible[1] }]) expect(tier(t.id, (t.plausible[0] + t.plausible[1]) / 2, ref), t.id).not.toBe('ok');
  expect(judge({ test: 'hb', value: 14 }, { ...child, dob: '1980-01-01' }, on).tier).toBe('ok');
});
it('one result that could not be judged keeps the whole from being called fine', () => {
  expect(worst(['ok', null])).toBeNull(); expect(worst(['ok', 'ok'])).toBe('ok'); expect(worst([null, 'improve', 'ok'])).toBe('improve'); expect(worst([null, 'urgent'])).toBe('urgent'); expect(worst([])).toBeNull();
});

afterEach(() => { release(); vi.unstubAllGlobals(); });
it('only one page can have the records open', async () => {
  let held = false; // one browser, as every tab sees it
  const request = async (_n: string, _o: unknown, f: (l: object | null) => unknown) => { if (held) return f(null); held = true; try { return await f({}); } finally { held = false; } };
  vi.stubGlobal('navigator', { locks: { request } });
  expect(await claim()).toBe(true); expect(await claim()).toBe(false);
  release(); await new Promise(r => setTimeout(r)); expect(await claim()).toBe(true);
});
