import { addDays, addMonths, today } from './dates';
import { VACCINES } from './vaccines';
import type { Data, Profile, Result } from './types';

/** An invented family, used for the demo. */
export function sampleData(): Data {
  const t = today();
  const person = (x: Partial<Profile> & Pick<Profile, 'id' | 'name' | 'dob' | 'sex' | 'blood'>): Profile => ({
    allergies: [], allergyNote: '', conditions: [], conditionNote: '', contactName: '', contactPhone: '', abha: '', ...x });
  const res = (o: Record<string, number>): Result[] => Object.entries(o).map(([test, value]) => ({ test, value }));
  const baby = person({ id: 'p4', name: 'Tara', dob: addDays(addMonths(t, -9), -12), sex: 'F', blood: 'B+', contactName: 'Meera (mother)', contactPhone: '99555 01234' });
  const vax: Record<string, string> = {};
  for (const v of VACCINES) if (v.group <= 3 && v.id !== 'pcv2') vax[`p4|${v.id}`] = addDays(baby.dob, v.at.d! + (v.at.d ? 2 : 0));
  const lab = (id: string, profileId: string, back: number, title: string, o: Record<string, number>) =>
    ({ id, profileId, date: addDays(t, -back), kind: 'lab' as const, title, results: res(o) });
  return {
    v: 1, vax, taken: {},
    profiles: [
      person({ id: 'p1', name: 'Raghav', dob: addDays(addMonths(t, -72 * 12), -40), sex: 'M', blood: 'O+', allergies: ['penicillin'], conditions: ['diabetes', 'hypertension', 'stroke'], contactName: 'Meera (daughter)', contactPhone: '99555 01234' }),
      person({ id: 'p2', name: 'Meera', dob: addDays(addMonths(t, -43 * 12), -90), sex: 'F', blood: 'B+', contactName: 'Arjun (husband)', contactPhone: '99555 04321' }),
      person({ id: 'p3', name: 'Arjun', dob: addDays(addMonths(t, -45 * 12), -10), sex: 'M', blood: 'A+', contactName: 'Meera (wife)', contactPhone: '99555 01234' }),
      baby,
    ],
    reports: [
      lab('r1', 'p1', 370, 'Yearly check-up', { hba1c: 8.4, fbs: 172, creat: 1.2, egfr: 64, ldl: 138, hdl: 37, tg: 210, hb: 13.4, k: 4.6, sys: 152, dia: 92 }),
      lab('r2', 'p1', 185, 'Diabetes follow-up', { hba1c: 7.6, fbs: 148, creat: 1.3, egfr: 58, k: 4.9, sys: 144, dia: 88 }),
      lab('r3', 'p1', 12, 'Diabetes follow-up', { hba1c: 7.1, fbs: 131, creat: 1.5, egfr: 49, k: 6.1, na: 138, ldl: 92, hdl: 41, tg: 158, hb: 13.1, plt: 214000, alt: 28, tsh: 2.6, b12: 182, sys: 134, dia: 82 }),
      lab('r4', 'p2', 30, 'Full body check-up', { hb: 10.4, fbs: 91, hba1c: 5.4, chol: 188, ldl: 104, hdl: 56, tg: 112, creat: 0.8, alt: 22, tsh: 6.2, vitd: 17, b12: 310, sys: 118, dia: 76 }),
      lab('r5', 'p3', 60, 'Office health camp', { hb: 15.1, fbs: 108, chol: 214, ldl: 131, hdl: 42, tg: 186, creat: 1.0, uric: 7.4, alt: 52, sys: 128, dia: 84 }),
    ],
    meds: [
      { id: 'm1', profileId: 'p1', drug: 'metformin', name: 'Metformin', dose: '500 mg', times: ['08:30', '20:30'], food: 'after', start: addDays(t, -300) },
      { id: 'm2', profileId: 'p1', drug: 'telmisartan', name: 'Telmisartan', dose: '40 mg', times: ['08:00'], food: 'any', start: addDays(t, -300) },
      { id: 'm3', profileId: 'p1', drug: 'clopidogrel', name: 'Clopidogrel', dose: '75 mg', times: ['13:30'], food: 'any', start: addDays(t, -200) },
      { id: 'm4', profileId: 'p2', drug: 'levothyroxine', name: 'Levothyroxine', dose: '25 mcg', times: ['07:00'], food: 'before', start: addDays(t, -20) },
    ],
  };
}

export const sampleReport = () => {
  const [y, m, d] = addDays(today(), -1).split('-');
  return `CITY DIAGNOSTIC LAB (sample)
Sample collected: ${d}/${m}/${y}
TEST                     RESULT   UNIT      REFERENCE RANGE
Haemoglobin (Hb)         11.2     g/dL      13.0 - 17.0
Total Leucocyte Count    7,800    /cumm     4000 - 11000
Platelet Count           2.35     lakh/cumm 1.5 - 4.5
Glucose, Fasting         118      mg/dL     70 - 100
HbA1c                    6.3      %         < 5.7
Serum Creatinine         1.0      mg/dL     0.7 - 1.3
Potassium                4.4      mmol/L    3.5 - 5.1
Total Cholesterol        226      mg/dL     < 200
HDL Cholesterol          44       mg/dL     > 40
LDL Cholesterol          196      mg/dL     < 100
Triglycerides            168      mg/dL     < 150
SGPT (ALT)               31       U/L       < 45
TSH                      3.1      uIU/mL    0.4 - 4.5
Vitamin D (25-OH)        14.8     ng/mL     30 - 100
BP 126/82 mmHg`;
};
