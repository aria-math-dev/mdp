import { describe, expect, it } from 'vitest';
import jsQR from 'jsqr';
import { extract, extractDate, extractResults } from '../src/core/extract';
import { judge, latest, TESTS } from '../src/core/labs';
import { checkDrug, DRUG, DRUGS, findDrug, pairAlert } from '../src/core/meds';
import { schedule } from '../src/core/vaccines';
import { payload, qr } from '../src/core/emergency';
import { addDays, addMonths, ageYears, today } from '../src/core/dates';
import { sampleData, sampleReport } from '../src/core/sample';
import { ics } from '../src/core/calendar';
import type { Profile } from '../src/core/types';

const person = (age: number, x: Partial<Profile> = {}): Profile => ({
  id: 'x', name: 'X', dob: addMonths(today(), -12 * age), sex: 'M', blood: 'O+', allergies: [], allergyNote: '', conditions: [],
  conditionNote: '', contactName: '', contactPhone: '', abha: '', ...x });
const val = (text: string) => Object.fromEntries(extractResults(text).map(r => [r.test, r.value]));
const tier = (test: string, value: number, p = person(40), ref = {}) => judge({ test, value, ...ref }, p, today()).tier;

describe('reading reports', () => {
  it('reads the sample report completely', () => {
    const e = extract(sampleReport());
    expect(e.kind).toBe('lab'); expect(e.date).toBe(addDays(today(), -1));
    expect(Object.fromEntries(e.results.map(r => [r.test, r.value]))).toEqual({ hb: 11.2, wbc: 7800, plt: 235000, fbs: 118, hba1c: 6.3, creat: 1, k: 4.4,
      chol: 226, hdl: 44, ldl: 196, tg: 168, alt: 31, tsh: 3.1, vitd: 14.8, sys: 126, dia: 82 });
    expect(e.results.filter(r => r.unsure)).toEqual([]);
    expect(e.results.find(r => r.test === 'plt')).toMatchObject({ refLo: 150000, refHi: 450000 });
  });
  it('converts units', () => {
    expect(val('Fasting Glucose 6.0 mmol/L')).toEqual({ fbs: 108.1 });
    expect(val('Creatinine 106 umol/L')).toEqual({ creat: 1.1988 });
    expect(val('Platelets 210 x10^3/uL 150 - 400')).toEqual({ plt: 210000 });
    expect(val('Platelet count 1,85,000 /cumm')).toEqual({ plt: 185000 });
    expect(val('WBC 6.5 10^3/µL')).toEqual({ wbc: 6500 });
  });
  it('does not mistake look-alike rows', () => {
    expect(val('Mean Corpuscular Hemoglobin 29 pg\nMCHC 33 g/dL\nVLDL 30 mg/dL\nLDL/HDL Ratio 3.1\nNon-HDL Cholesterol 150\nUrine Creatinine 90 mg/dL\nMean Platelet Volume 9 fL\nBlood Urea Nitrogen 14 mg/dL\nEstimated average glucose 140 mg/dL')).toEqual({});
    expect(val('Glycosylated Hemoglobin 7.2 %')).toEqual({ hba1c: 7.2 });
    expect(val('Vitamin B12 180 pg/mL\n25-OH Vitamin D 12 ng/mL')).toEqual({ b12: 180, vitd: 12 });
  });
  it('takes the result, not the range, when the range is printed first', () => {
    const [r] = extractResults('Sodium 135 - 145 mmol/L 128');
    expect(r).toMatchObject({ value: 128, unsure: true });
  });
  it('flags a missing unit, and does not hide an impossible value', () => {
    expect(extractResults('Potassium 4.4')[0].unsure).toBe(true);
    // A lost point: shown as read, marked, and the review screen will not save it until it is put right.
    expect(extractResults('Potassium 440 mmol/L')[0]).toMatchObject({ value: 440, unsure: true });
    expect(extractResults('Platelets 2.1')).toEqual([]);
  });
  it('survives common photo misreadings', () =>
    expect(val('HbAlc 7.9 % 4.0 - 5.6\nHemoglobin Alc 7.1 %\nVitamin Bl2 180 pg/mL')).toEqual({ hba1c: 7.9, b12: 180 }));
  it('joins a value on the next line', () => expect(val('TSH\n6.8 uIU/mL')).toEqual({ tsh: 6.8 }));
  it('reads dates day-first and skips birth dates', () => {
    expect(extractDate('DOB: 01/02/1960\nReported 05/03/2024')).toBe('2024-03-05');
    expect(extractDate('Collected on 7 Aug 2023')).toBe('2023-08-07');
  });
  it('recognises a prescription', () => {
    const e = extract('Rx\nTab Glycomet 500 1-0-1\nTab. Ecosprin 75 0-1-0');
    expect(e.kind).toBe('prescription'); expect(e.drugs.sort()).toEqual(['aspirin', 'metformin']);
  });
});

describe('three tiers', () => {
  it('uses the limits', () => {
    expect(tier('hba1c', 5.6)).toBe('ok'); expect(tier('hba1c', 5.7)).toBe('improve'); expect(tier('hba1c', 10)).toBe('urgent');
    expect(tier('k', 6)).toBe('urgent'); expect(tier('hb', 12.5)).toBe('improve'); expect(tier('hb', 12.5, person(40, { sex: 'F' }))).toBe('ok');
  });
  it('lets the stricter of two ranges win, never the looser', () => {
    expect(tier('ldl', 130, person(40), { refHi: 900 })).toBe('improve');
    expect(tier('tsh', 4.3, person(40), { refLo: 0.4, refHi: 4 })).toBe('improve');
    expect(tier('k', 6.5, person(40), { refLo: 1, refHi: 12 })).toBe('urgent');
  });
  it('never calls a child or pregnant result fine without the lab’s range', () => {
    expect(tier('hb', 13.5, person(4))).toBeNull();
    expect(tier('hb', 12, person(4), { refLo: 11, refHi: 14 })).toBe('ok');
    expect(tier('hb', 6, person(4))).toBe('urgent');
    expect(tier('tsh', 3, person(30, { sex: 'F', conditions: ['pregnant'] }))).toBeNull();
  });
  it('every out-of-range direction has advice in every language', () => {
    for (const t of TESTS) {
      const rs = 'F' in t.ok ? [t.ok.F, t.ok.M] : [t.ok];
      for (const [lo, hi] of [...rs, t.crit]) { if (lo != null) expect(t.lo, t.id).toBeTruthy(); if (hi != null) expect(t.hi, t.id).toBeTruthy(); }
    }
  });
  it('shows only the newest reading, worst first', () => {
    const d = sampleData(), l = latest(d.reports, d.profiles[0]);
    expect(l[0]).toMatchObject({ test: 'k', tier: 'urgent' }); expect(l.find(r => r.test === 'hba1c')!.value).toBe(7.1);
  });
});

describe('medicine checks', () => {
  const med = (drug: string) => ({ id: drug, profileId: 'x', drug, name: drug, dose: '', times: [], food: 'any' as const, start: today() });
  const levels = (id: string, p = person(40), others: string[] = [], labs: never[] = []) => checkDrug(DRUG[id], p, others.map(med), labs).map(a => `${a.kind}:${a.level}`);
  it('catches interactions both ways', () => {
    expect(pairAlert(DRUG.ibuprofen, DRUG.warfarin)?.level).toBe('stop');
    for (const a of DRUGS) for (const b of DRUGS) expect(pairAlert(a, b)).toEqual(pairAlert(b, a));
    expect(levels('ibuprofen', person(40), ['warfarin'])).toEqual(['interaction:stop']);
    expect(levels('paracetamol', person(40), ['metformin'])).toEqual([]);
  });
  it('ignores finished medicines', () =>
    expect(checkDrug(DRUG.ibuprofen, person(40), [{ ...med('warfarin'), start: '2020-01-01', end: '2020-02-01' }], [])).toEqual([]));
  it('restricts by age', () => {
    expect(levels('aspirin', person(10))).toContain('age:stop'); expect(levels('glimepiride', person(65))).toContain('age:stop');
    expect(levels('glimepiride', person(64))).toEqual([]);
  });
  it('uses allergies, conditions and lab results', () => {
    expect(levels('amoxicillin', person(40, { allergies: ['penicillin'] }))).toEqual(['allergy:stop']);
    expect(levels('ibuprofen', person(40, { conditions: ['kidney'] }))).toEqual(['condition:stop']);
    const d = sampleData(), p = d.profiles[0];
    expect(checkDrug(DRUG.telmisartan, p, [], latest(d.reports, p)).some(a => a.kind === 'lab' && a.level === 'stop')).toBe(true);
  });
  it('finds brands', () => { expect(findDrug('Dolo 650')?.id).toBe('paracetamol'); expect(findDrug('')).toBeUndefined(); expect(findDrug('Zyz')).toBeUndefined(); });
});

describe('vaccines, dates, emergency card', () => {
  it('dates the schedule from birth', () => {
    const rows = schedule(person(0, { dob: '2025-01-31', sex: 'F' }), { 'x|bcg': '2025-01-31' }, '2025-11-15');
    const s = Object.fromEntries(rows.map(r => [r.v.id, r]));
    expect(s.bcg.state).toBe('done'); expect(s.penta1).toMatchObject({ from: '2025-03-14', state: 'overdue' });
    expect(s.mr1).toMatchObject({ from: '2025-10-31', state: 'due' }); expect(s.mr2.state).toBe('later');
    expect(schedule(person(0), {}).some(r => r.v.id === 'hpv')).toBe(false);
  });
  it('handles short months and birthdays', () => {
    expect(addMonths('2025-01-31', 1)).toBe('2025-02-28'); expect(ageYears('2000-06-15', '2020-06-14')).toBe(19); expect(ageYears('2000-06-15', '2020-06-15')).toBe(20);
  });
  it('QR decodes back to the same text, including Indian scripts', () => {
    const d = sampleData(), text = payload({ ...d.profiles[0], name: 'ராகவ்' }, d.meds), m = qr(text), z = 4, n = (m.length + 8) * z;
    const px = new Uint8ClampedArray(n * n * 4).fill(255);
    m.forEach((row, r) => row.forEach((on, c) => { if (on) for (let y = 0; y < z; y++) for (let x = 0; x < z; x++) { const i = (((r + 4) * z + y) * n + (c + 4) * z + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0; } }));
    expect(jsQR(px, n, n)?.data).toBe(text);
    expect(text).toContain('ALLERGIES: Penicillin');
  });
  it('calendar file names no medicine or person', () => {
    const f = ics(sampleData().meds, 'Medicine time');
    expect(f.match(/BEGIN:VEVENT/g)).toHaveLength(5); expect(f).not.toMatch(/metformin|raghav/i);
  });
});

describe('the wording of a real lab', () => { // Dr Lal PathLabs' own published sample, patient "Mr. DUMMY"
  const val = (s: string) => Object.fromEntries(extractResults(s).map(r => [r.test, r.value]));
  it('the 25 in the name of vitamin D is not the result', () => {
    expect(val('VITAMIN D, 25 - HYDROXY, SERUM\n(CLIA)\nVitamin D, 25 Hydroxy 150.00 nmol/L 75.00 - 250.00').vitd).toBeCloseTo(60.1, 1);
    expect(val('Vitamin D (25-OH) 18.4 ng/mL 30 - 100')).toEqual({ vitd: 18.4 }); expect(val('25 (OH) Vitamin D3 41 ng/mL')).toEqual({ vitd: 41 });
    expect(val('Vitamin D 25 ng/mL 30 - 100')).toEqual({ vitd: 25 }); expect(val('Vitamin D Total, 25 Hydroxy 22 ng/mL')).toEqual({ vitd: 22 });
    expect(val('Vitamin D 1,25 Dihydroxy 45 pg/mL')).toEqual({});
  });
  it('a limit never stands in for a result that was not read', () => {
    expect(val('Triglycerides mg/dL Normal < 150, GPO')).toEqual({}); expect(val('HbA1c Less than 7%')).toEqual({});
    expect(val('Triglycerides 55 mg/dL Normal: < 150, GPO')).toEqual({ tg: 55 }); expect(val('SGOT (AST) 22 U/L <34')).toEqual({ ast: 22 }); expect(val('Bilirubin Total <0.2 mg/dL 0.3 - 1.2')).toEqual({ bili: 0.2 });
  });
  it('risk tables below the lipids are not results', () => {
    expect(val('HDL Cholesterol 30.00 mg/dL >40.00\nLDL Cholesterol, Calculated 50.00 mg/dL <100.00\nVLDL Cholesterol,Calculated 20.00 mg/dL <30.00\nNon-HDL Cholesterol 70 mg/dL <130\n| | LDL CHOLESTEROL | NON HDL CHLOESTEROL|\n| Extreme | <50 | <80 | |')).toEqual({ hdl: 30, ldl: 50 });
  });
});
