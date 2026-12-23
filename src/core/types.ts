export type Lang = 'en' | 'hi' | 'ta';
/** One text in every language, in the order of LANGS. */
export type L = readonly [string, string, string];
export const LANGS: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' }, { id: 'hi', name: 'हिन्दी' }, { id: 'ta', name: 'தமிழ்' },
];
export const tr = (t: L, lang: Lang) => t[lang === 'en' ? 0 : lang === 'hi' ? 1 : 2];

export type Sex = 'F' | 'M';
export type Allergy = 'penicillin' | 'nsaid' | 'macrolide' | 'sulfa';
export type Condition =
  | 'diabetes' | 'hypertension' | 'heart' | 'heartFailure' | 'stroke' | 'kidney' | 'liver' | 'ulcer' | 'asthma' | 'pregnant';

export interface Profile {
  id: string; name: string; dob: string; sex: Sex; blood: string;
  allergies: Allergy[]; allergyNote: string;
  conditions: Condition[]; conditionNote: string;
  contactName: string; contactPhone: string; abha: string;
}
export interface Result { test: string; value: number; refLo?: number; refHi?: number }
export type DocKind = 'lab' | 'prescription' | 'other';
export interface Report {
  id: string; profileId: string; date: string; kind: DocKind; title: string;
  results: Result[]; fileId?: string; fileName?: string; fileType?: string;
}
export type Food = 'before' | 'after' | 'any';
export interface Med {
  id: string; profileId: string; drug?: string; name: string; dose: string;
  times: string[]; food: Food; start: string; end?: string; doctorAware?: boolean;
}
export interface Data {
  v: 1; profiles: Profile[]; reports: Report[]; meds: Med[];
  /** `${medId}|${date}|${time}` */ taken: Record<string, true>;
  /** `${profileId}|${vaccineId}` -> date given */ vax: Record<string, string>;
}
export const MAX_PROFILES = 4;
export const emptyData = (): Data => ({ v: 1, profiles: [], reports: [], meds: [], taken: {}, vax: {} });
export const uid = () => crypto.randomUUID();
