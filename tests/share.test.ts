import { expect, it } from 'vitest';
import { join, pack, unpack } from '../src/core/share';
import { newCode, openParcel, sealParcel } from '../src/core/vault';
import { sampleData } from '../src/core/sample';
import { emptyData } from '../src/core/types';

const d = sampleData();
it('travels locked, and opens only with the code', async () => {
  const code = newCode(), file = await sealParcel(pack(d, 'p1'), code);
  expect(code).toMatch(/^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/); expect(file).not.toMatch(/Raghav|Metformin/);
  await expect(openParcel(file, newCode())).rejects.toThrow();
  const got = unpack(await openParcel(file, code.toLowerCase().replaceAll('-', ' ')));
  const there = join(emptyData(), got)!;
  expect(there.profiles).toEqual([d.profiles[0]]);
  expect(there.reports.map(r => r.results.length)).toEqual(d.reports.filter(r => r.profileId === 'p1').map(r => r.results.length));
  expect(there.meds).toHaveLength(3);
});
it('sends one person only, without the photo', () => {
  const a = pack({ ...d, reports: d.reports.map(r => ({ ...r, fileId: 'f', fileName: 'x.jpg' })) }, 'p2');
  expect(JSON.stringify(a)).not.toMatch(/Raghav|"fileId|x\.jpg|"p1"/);
});
it('updates without removing what the other phone added', () => {
  const mine = { ...d.reports[0], id: 'own' }, before = { ...d, reports: [...d.reports.slice(1), mine] };
  const after = join(before, unpack(pack({ ...d, meds: d.meds.map(m => m.id === 'm1' ? { ...m, dose: '850 mg' } : m) }, 'p1')))!;
  expect(after.reports).toHaveLength(d.reports.length + 1); expect(after.meds.find(m => m.id === 'm1')!.dose).toBe('850 mg'); expect(after.profiles).toHaveLength(4);
});
it('refuses a fifth person', () => expect(join(d, unpack({ ...pack(d, 'p1'), profile: { ...d.profiles[0], id: 'new' } }))).toBeNull());
it('cleans what it is given', () => {
  const a = pack(d, 'p1') as unknown as Record<string, unknown[]>;
  const got = unpack({ ...a, reports: [{ id: 'x', date: '2025-01-01', results: [{ test: '__proto__', value: 1 }, { test: 'hb', value: 9999 }, { test: 'hb', value: 12 }] }], taken: ['m4|2025-01-01|08:00'] });
  expect(got.reports[0].results).toEqual([{ test: 'hb', value: 12, refLo: undefined, refHi: undefined }]); expect(got.taken).toEqual([]);
  expect(() => unpack({ ...a, profile: { id: 'p1', name: 'x', dob: 'never' } })).toThrow(); expect(() => unpack(null)).toThrow();
  const theft = join(d, unpack({ ...a, meds: [{ ...d.meds[3], dose: 'stolen' }] }))!; // m4 is someone else's
  expect(theft.meds.find(m => m.id === 'm4')).toEqual(d.meds[3]);
});
