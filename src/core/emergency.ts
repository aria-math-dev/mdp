import qrcode from 'qrcode-generator';
import { ageYears, today } from './dates';
import { maybeTwo } from './brands';
import { DRUG, isActive } from './meds';
import type { Allergy, Condition, Med, Profile } from './types';

// Always English: it is written for ambulance and hospital staff anywhere in India.
const A: Record<Allergy, string> = { penicillin: 'Penicillin', nsaid: 'Aspirin/NSAID painkillers', macrolide: 'Macrolide antibiotics', sulfa: 'Sulfa drugs' };
const C: Record<Condition, string> = {
  diabetes: 'Diabetes', hypertension: 'High blood pressure', heart: 'Heart disease', heartFailure: 'Heart failure', stroke: 'Past stroke',
  kidney: 'Kidney disease', liver: 'Liver disease', ulcer: 'Stomach ulcer', asthma: 'Asthma/COPD', pregnant: 'Pregnant',
};
/** The name as typed, always: the generic is our guess, added only when the typed name holds nothing more. */
const title = (m: Med) => { const d = m.drug ? DRUG[m.drug] : undefined;
  return !d || maybeTwo(m.name, d.names) || m.name.toLowerCase().includes(d.name[0].toLowerCase()) ? m.name : `${m.name} (${d.name[0]})`; };
export interface Card { blood: string; allergies: string; conditions: string; meds: string; contact: string }
const NONE = 'None recorded';
export function card(p: Profile, meds: Med[]): Card {
  const join = (xs: string[]) => xs.map(x => x.trim()).filter(Boolean).join(', ') || NONE;
  return {
    blood: p.blood || 'Unknown',
    allergies: join([...p.allergies.map(a => A[a]), p.allergyNote]),
    conditions: join([...p.conditions.map(c => C[c]), p.conditionNote]),
    meds: join(meds.filter(m => m.profileId === p.id && isActive(m)).map(m => `${title(m)} ${m.dose}`)),
    contact: [p.contactName, p.contactPhone].filter(Boolean).join(' ') || NONE,
  };
}
/** The information itself, not a link: any phone camera shows it with no internet and no app. */
export function payload(p: Profile, meds: Med[]) {
  const c = card(p, meds);
  return ['MEDICAL EMERGENCY CARD', `${p.name}, ${ageYears(p.dob)}y, ${p.sex}`, `BLOOD: ${c.blood} (self-reported)`,
    `ALLERGIES: ${c.allergies}`, `CONDITIONS: ${c.conditions}`, `MEDICINES: ${c.meds}`, `CALL: ${c.contact}`, `Updated ${today()}`].join('\n');
}
export function qr(text: string): boolean[][] {
  qrcode.stringToBytes = s => [...new TextEncoder().encode(s)];
  const q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}
