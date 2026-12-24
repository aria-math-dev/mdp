import { expect, test } from 'vitest';
import { TEST } from '../src/core/labs';

// An urgent result already says "today", so advice must not name a slower time.
test('advice never says to see a doctor "soon"', () => {
  const all = Object.entries(TEST);
  expect(all.length).toBeGreaterThan(20);
  for (const [id, t] of all) expect([...(t.lo ?? []), ...(t.hi ?? [])].join(' '), id).not.toMatch(/doctor soon|जल्द डॉक्टर|விரைவில் மருத்துவ/);
});
