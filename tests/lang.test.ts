import { expect, it } from 'vitest';
import * as TEXT from '../src/i18n';
import { TESTS } from '../src/core/labs';
import { DRUGS } from '../src/core/meds';
import { ILLNESS, WORKS } from '../src/core/works';
import { STUDIES } from '../src/core/studies';
import { PRIVACY } from '../src/core/privacy';

const all: [string, string[]][] = [];
const walk = (at: string, v: unknown) => {
  if (Array.isArray(v) && v.length === 3 && v.every(q => typeof q === 'string') && /[\u0900-\u097f]/.test(v[1])) all.push([at, v]);
  else if (v && typeof v === 'object') for (const [k, q] of Object.entries(v)) walk(`${at}.${k}`, q);
};
walk('ui', { ...TEXT }); walk('lab', TESTS); walk('drug', DRUGS); walk('ill', ILLNESS); walk('works', WORKS); walk('study', STUDIES); walk('privacy', PRIVACY);
const numbers = (s: string) => (s.match(/\d+(?:[.,]\d+)?/g) ?? []).sort().join(' ');

it('every number is the same in all three languages', () => {
  expect(all.length).toBeGreaterThan(1500);
  for (const [at, [en, hi, ta]] of all) if (at !== 'study.amoxicillin.1.say') { expect(numbers(hi), at).toBe(numbers(en)); expect(numbers(ta), at).toBe(numbers(en)); } // there, "1" is a word in Tamil
});
it('what to stop, and whom to see, is said in all three', () => {
  const must: [RegExp, RegExp, RegExp][] = [[/: stop\b/, /बंद|रोक/, /நிறுத்/], [/\bdoctor\b/, /डॉक्टर/, /மருத்துவ/], [/\bhospital\b/, /अस्पताल|भर्ती/, /மருத்துவமனை/], [/same day/, /उसी दिन/, /அன்றே|அதே நாள்/], [/at once/, /तुरंत/, /உடனே|உடனடி/], [/\b112\b/, /112/, /112/], [/\balcohol\b/, /शराब/, /மது/]];
  for (const [at, [en, hi, ta]] of all) for (const [e, h, t] of must) if (e.test(en)) { expect(hi, `${at} ${e}`).toMatch(h); expect(ta, `${at} ${e}`).toMatch(t); }
});
