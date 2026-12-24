/**
 * One person's records, for a relative's phone. There is no server: the locked file travels by any
 * messenger and the code by voice. What arrives is rebuilt field by field, never trusted as it is.
 */
import { DRUG } from './meds';
import { TEST } from './labs';
import { isDate } from './dates';
import { VACCINES } from './vaccines';
import { MAX_PROFILES, type Allergy, type Condition, type Data, type Med, type Profile, type Report } from './types';

export interface Parcel { profile: Profile; reports: Report[]; meds: Med[]; taken: string[]; vax: Record<string, string> }

export function pack(d: Data, id: string): Parcel {
  const meds = d.meds.filter(m => m.profileId === id), mine = new Set(meds.map(m => m.id));
  return {
    profile: d.profiles.find(p => p.id === id)!, meds,
    // The photo or PDF itself stays behind; the numbers travel.
    reports: d.reports.filter(r => r.profileId === id).map(({ fileId: _a, fileName: _b, fileType: _c, ...r }) => r),
    taken: Object.keys(d.taken).filter(k => mine.has(k.split('|')[0])),
    vax: Object.fromEntries(Object.entries(d.vax).filter(([k]) => k.startsWith(`${id}|`)).map(([k, v]) => [k.slice(id.length + 1), v])),
  };
}

const ALLERGIES: Allergy[] = ['penicillin', 'nsaid', 'macrolide', 'sulfa'];
const CONDITIONS: Condition[] = ['diabetes', 'hypertension', 'heart', 'heartFailure', 'stroke', 'kidney', 'liver', 'ulcer', 'asthma', 'pregnant'];
type Raw = Record<string, unknown>;
const obj = (x: unknown): Raw => x && typeof x === 'object' && !Array.isArray(x) ? x as Raw : {};
const list = (x: unknown) => Array.isArray(x) ? x : [];
const str = (x: unknown, n = 120) => typeof x === 'string' ? x.slice(0, n) : '';
const id = (x: unknown) => { const s = str(x, 80); if (!/^[\w-]+$/.test(s)) throw new Error('id'); return s; };
const day = (x: unknown) => { const s = str(x, 10); if (!isDate(s)) throw new Error('date'); return s; };
const number = (x: unknown) => typeof x === 'number' && Number.isFinite(x) ? x : undefined;

export function unpack(x: unknown): Parcel {
  const a = obj(x), p = obj(a.profile), pid = id(p.id);
  if (!str(p.name).trim()) throw new Error('name');
  const meds: Med[] = list(a.meds).map(obj).map(m => ({
    id: id(m.id), profileId: pid, drug: typeof m.drug === 'string' && Object.hasOwn(DRUG, m.drug) ? m.drug : undefined, name: str(m.name), dose: str(m.dose, 40),
    times: list(m.times).filter((t): t is string => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)), food: m.food === 'before' || m.food === 'after' ? m.food : 'any',
    start: day(m.start), end: m.end == null ? undefined : day(m.end), doctorAware: m.doctorAware === true || undefined,
  }));
  const mine = new Set(meds.map(m => m.id));
  return {
    profile: {
      id: pid, name: str(p.name, 60).trim(), dob: day(p.dob), sex: p.sex === 'M' ? 'M' : 'F', blood: /^(A|B|AB|O)[+-]$/.test(str(p.blood)) ? str(p.blood) : '',
      allergies: ALLERGIES.filter(k => list(p.allergies).includes(k)), allergyNote: str(p.allergyNote), conditions: CONDITIONS.filter(k => list(p.conditions).includes(k)), conditionNote: str(p.conditionNote),
      contactName: str(p.contactName, 60), contactPhone: str(p.contactPhone, 20), abha: str(p.abha, 14).replace(/\D/g, ''),
    },
    reports: list(a.reports).map(obj).map(r => ({
      id: id(r.id), profileId: pid, date: day(r.date), kind: r.kind === 'prescription' || r.kind === 'other' ? r.kind : 'lab', title: str(r.title),
      results: list(r.results).map(obj).flatMap(q => {
        const test = str(q.test), value = number(q.value);
        if (!Object.hasOwn(TEST, test) || value == null || value < TEST[test].plausible[0] || value > TEST[test].plausible[1]) return [];
        return [{ test, value, refLo: number(q.refLo), refHi: number(q.refHi) }];
      }),
    })),
    meds,
    taken: list(a.taken).filter((k): k is string => typeof k === 'string' && /^[\w-]+\|\d{4}-\d{2}-\d{2}\|\d{2}:\d{2}$/.test(k) && mine.has(k.split('|')[0])),
    vax: Object.fromEntries(Object.entries(obj(a.vax)).filter(([k, v]) => VACCINES.some(q => q.id === k) && typeof v === 'string' && isDate(v)) as [string, string][]),
  };
}

/** Adds the person, or brings them up to date. Nothing already on this phone is removed. Null when the family is full. */
export function join(d: Data, a: Parcel): Data | null {
  const pid = a.profile.id, known = d.profiles.some(p => p.id === pid);
  if (!known && d.profiles.length >= MAX_PROFILES) return null;
  // An id that already belongs to someone else here must not be taken over.
  const free = <T extends { id: string; profileId: string }>(mine: T[], theirs: T[]) => theirs.filter(q => !mine.some(m => m.id === q.id && m.profileId !== pid));
  const over = <T extends { id: string; profileId: string }>(mine: T[], theirs: T[]) => {
    const add = free(mine, theirs), by = new Map(add.map(q => [q.id, q]));
    return [...mine.map(m => by.has(m.id) ? { ...m, ...by.get(m.id)! } : m), ...add.filter(q => !mine.some(m => m.id === q.id))];
  };
  const theirMeds = new Set(free(d.meds, a.meds).map(m => m.id));
  return {
    ...d, profiles: known ? d.profiles.map(p => p.id === pid ? a.profile : p) : [...d.profiles, a.profile],
    reports: over(d.reports, a.reports), meds: over(d.meds, a.meds),
    taken: { ...d.taken, ...Object.fromEntries(a.taken.filter(k => theirMeds.has(k.split('|')[0])).map(k => [k, true as const])) },
    vax: { ...d.vax, ...Object.fromEntries(Object.entries(a.vax).map(([k, v]) => [`${pid}|${k}`, v])) },
  };
}
