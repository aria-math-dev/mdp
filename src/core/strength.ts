import { WORDS } from './words';

/**
 * How hard a passphrase is to guess, in bits, on the cautious side. A guesser tries common words, names, dates and
 * keyboard rows first, so those count for little however many characters they have. An estimate, not a promise.
 */
const COMMON = new Set(('password passwd passphrase secret letmein welcome admin login master iloveyou love baby princess sunshine monkey dragon football cricket shadow superman batman pokemon hello test ' +
  'vitalis sample family health medicine doctor hospital my own your our the and is in at of to me you we home house mother father mom dad mummy papa amma appa brother sister son daughter wife husband ' +
  'india indian bharat delhi mumbai chennai bangalore bengaluru kolkata hyderabad pune chandigarh tamil hindi krishna ganesh shiva lakshmi sai ram om jai shri murugan allah jesus god ' +
  'raj rahul amit priya neha rohan arjun raghav meera tara asha aditya ananya kumar singh sharma patel reddy khan gupta sachin dhoni kohli virat google facebook whatsapp samsung apple iphone android').split(' '));
const KNOWN = new Set(WORDS), ROWS = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1qaz2wsx3edc'].flatMap(r => [r, [...r].reverse().join('')]);
const PLAIN: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };
export const WEAK = 35, STRONG = 45;

const run = (s: string, i: number) => { // the longest keyboard row, alphabet, count or repeated sign from here
  let n = 1; while (s[i + n] === s[i]) n++;
  let best = n; for (const r of ROWS) { let k = r.indexOf(s[i]), m = 0; while (k >= 0 && k + m < r.length && s[i + m] === r[k + m]) m++; best = Math.max(best, m); }
  return best;
};
const word = (w: string) => COMMON.has(w) ? 7 : KNOWN.has(w) ? 9 : 0;

export function bits(pass: string) {
  const s = pass.normalize('NFKC').toLowerCase(), seen = new Set<string>(); let sum = 0;
  if (COMMON.has([...s.replace(/[\d!@#$%^&*.\s]+$/, '')].map(c => PLAIN[c] ?? c).join(''))) return 12; // P@ssw0rd123
  const once = (k: string, b: number) => { sum += seen.has(k) ? 1 : b; seen.add(k); };
  for (let i = 0; i < s.length;) {
    const letters = s.slice(i).match(/^[\p{L}\p{M}]+/u)?.[0];
    if (letters && word(letters)) { once(letters, word(letters)); i += letters.length; continue; } // before rows: "pony" holds p-o-n, the alphabet backwards
    const row = run(s, i); if (row >= 3) { once(s.slice(i, i + row), 5); i += row; continue; }
    if (letters) {
      // A word made of known words, such as "mothermango", counts as those words.
      let left = letters, parts = 0, all = true;
      while (left) { let n = Math.min(12, left.length); while (n > 1 && !word(left.slice(0, n))) n--; if (n < 2) { all = false; break; } parts += word(left.slice(0, n)); left = left.slice(n); }
      once(letters, all ? parts : Math.min(letters.length * 4.7, 12 + Math.max(0, letters.length - 8) * 2.5)); i += letters.length; continue;
    }
    const digits = s.slice(i).match(/^\d+/)?.[0];
    if (digits) { once(digits, /^(19|20)\d\d$/.test(digits) ? 6 : digits.length === 6 || digits.length === 8 ? 14 : Math.min(20, digits.length * 3.3)); i += digits.length; continue; }
    once(`${s[i]}${i}`, /\s|-/.test(s[i]) ? .5 : 4); i++;
  }
  const inner = pass.replace(/(^|\s)\p{Lu}/gu, '$1').match(/\p{Lu}/gu)?.length ?? 0;
  return sum + Math.min(8, inner * 1.5);
}
export const grade = (pass: string) => { const b = bits(pass); return pass.length < 8 || b < WEAK ? 'weak' : b < STRONG ? 'fair' : 'strong'; };
