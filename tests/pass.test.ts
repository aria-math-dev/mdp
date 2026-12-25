import { expect, it } from 'vitest';
import { bits, grade } from '../src/core/strength';
import { suggest, WORDS } from '../src/core/words';
it('easy ones are refused', () => { for (const p of ['12345678', 'password', 'P@ssw0rd123', 'Password2024!', 'qwertyuiop', 'aaaaaaaaaaaa', 'abcdefghijkl', 'raghav1954', 'sample family', 'iloveyou', '9876543210', '15081947', 'Krishna@108', 'chennai1234', 'my own family', 'mango mango mango mango', 'short', 'ammaappa1970', 'qwerty123456asdfgh']) expect(grade(p), `${p} ${bits(p)}`).toBe('weak'); });
it('good ones pass', () => { for (const p of ['seven purple goats sing loudly', 'kettle orbit velvet mango', 'xK9$vQ2!mL7p', 'நீல யானை மழை பாடல் கடிகாரம்', 'नीला हाथी बारिश गाना घड़ी']) expect(grade(p), `${p} ${bits(p)}`).not.toBe('weak'); });
it('suggestions are strong and drawn from plain words', () => {
  expect(new Set(WORDS).size).toBe(WORDS.length); expect(WORDS.length).toBeGreaterThanOrEqual(512); expect(WORDS.every(w => /^[a-z]{3,9}$/.test(w))).toBe(true);
  const all = ['brick pony wheel coin pond', ...Array.from({ length: 3000 }, () => suggest())]; expect(new Set(all).size).toBe(3001); for (const s of all) expect(grade(s), `${s} ${bits(s)}`).toBe('strong');
});
