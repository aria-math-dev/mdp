import { describe, expect, it } from 'vitest';
import { crisp, clean, DOUBT, restorePoints, rotate, type Box, type Gray } from '../src/core/photo';
import { differs, extractDate, extractResults, merge, rowsOf, type Extracted, type Found } from '../src/core/extract';

const b = (x0: number, y0: number, x1: number, y1: number): Box => ({ x0, y0, x1, y1 });
const one = b(0, 0, 10, 20), dot = b(13, 17, 16, 20), six = b(19, 0, 31, 20), H = b(40, 0, 52, 20);
const found = (value: number, o: Partial<Found> = {}): Extracted => ({ kind: 'lab', date: null, drugs: [], results: [{ test: 'creat', value, unsure: false, line: '', ...o }] });

describe('lost decimal points', () => {
  it('puts back a dot that is in the picture', () => expect(restorePoints('16H', b(0, 0, 52, 20), [one, dot, six, H])).toBe('1.6H'));
  it('leaves a whole number alone', () => expect(restorePoints('16', b(0, 0, 31, 20), [one, six])).toBe('16'));
  it('does not double a dot that was read', () => expect(restorePoints('1.6', b(0, 0, 31, 20), [one, dot, six])).toBe('1.6'));
  it('ignores dust above the line', () => expect(restorePoints('16', b(0, 0, 31, 20), [one, b(13, 5, 16, 8), six])).toBe('16'));
  it('doubts a number that does not match its marks', () => {
    const w = restorePoints('166', b(0, 0, 31, 20), [one, dot, six]); expect(w).toBe('166' + DOUBT);
    expect(extractResults(`Serum Urea ${w} mg/dL 15 - 40`)[0]).toMatchObject({ value: 166, unsure: true });
    expect(extractResults(`Serum Urea 166 mg/dL 15${DOUBT} - 40`)[0]).toMatchObject({ value: 166, refHi: 40, unsure: false });
  });
  it('works on whole rows', () => expect(rowsOf({ blocks: [{ paragraphs: [{ lines: [{ words: [{ text: 'HbAlc', bbox: b(-90, 0, -40, 20) }, { text: '16', bbox: b(0, 0, 31, 20) }] }] }] }] }, [one, dot, six])).toBe('HbA1c 1.6'));
});

describe('two readings of one photo', () => {
  it('trusts a number both agree on', () => expect(merge(found(1.6), found(1.6)).results[0]).toMatchObject({ value: 1.6, unsure: false }));
  it('flags a disagreement and prefers the one with a point', () => expect(merge(found(16), found(1.6)).results[0]).toMatchObject({ value: 1.6, unsure: true }));
  it('flags a number only one reading found', () => expect(merge(found(1.6), { ...found(1), results: [] }).results[0].unsure).toBe(true));
  it('flags a bare number where a decimal is expected', () => expect(merge(found(16), found(16)).results[0].unsure).toBe(true));
});

describe('a number read once more by itself', () => {
  it('can restore a point but never remove one', () => { expect(differs('3.41', '341')).toBe(false); expect(differs('341', '3.41')).toBe(true); expect(differs('6.12', '0.12')).toBe(true); expect(differs('1.00', '1')).toBe(false); });
  it('replaces the first reading only when both photos agree, and stays marked', () => {
    const f = (value: number, seen: string, alone?: string) => ({ ...found(value), results: [{ ...found(value).results[0], seen, alone }] });
    expect(merge(f(6.12, '6.12', '0.12'), f(6.12, '6.12', '0.12')).results[0]).toMatchObject({ value: .12, unsure: true });
    expect(merge(f(6.12, '6.12', '0.12'), f(6.12, '6.12')).results[0]).toMatchObject({ value: 6.12, unsure: true });
  });
});

describe('cleaning', () => {
  const page = (w: number, h: number): Gray => {
    const px = new Uint8ClampedArray(w * h).fill(200);
    for (let row = 0; row < 12; row++) for (let k = 0; k < 14; k++) for (let y = 0; y < 14; y++) for (let x = 0; x < 9; x++) px[(60 + row * 45 + y + (k * 14 * .05 | 0)) * w + 60 + k * 14 + x] = 40;
    for (let x = 20; x < w - 20; x++) px[90 * w + x] = px[91 * w + x] = 30;
    return { w, h, px };
  };
  it('keeps letters, drops the long line and levels the rows', () => {
    const c = clean(page(700, 700));
    expect(c.letters).toBe(168); expect(c.marks).toHaveLength(168); expect(c.sideways).toBe(false);
    const row = c.marks.filter(m => m.y0 < c.marks[0].y1 && m.y1 > c.marks[0].y0).map(m => m.y0);
    expect(Math.max(...row) - Math.min(...row)).toBeLessThan(5);
  });
  it('rubs out a colon', () => {
    const g = page(700, 700), put = (y0: number) => { for (let y = y0; y < y0 + 3; y++) for (let x = 262; x < 265; x++) g.px[y * 700 + x] = 40; };
    put(75); put(82);
    expect(clean(g).marks).toHaveLength(168);
  });
  it('keeps a short number alone in a wide gap, and still drops dust', () => {
    const g = page(700, 700), box = (x0: number, y0: number, w: number, h: number) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) g.px[y * 700 + x] = 40; };
    const tilt = (x: number, row: number) => 60 + row * 45 + Math.round((x - 60) * .05); // the rows of this page lean
    box(480, tilt(480, 3), 9, 14); box(494, tilt(494, 3), 9, 14); // two digits on a row
    box(480, tilt(480, 6), 9, 14); box(493, tilt(493, 6) + 11, 3, 3); box(500, tilt(500, 6), 9, 14); // two digits with a point
    box(480, tilt(480, 8) + 22, 9, 14); box(560, tilt(560, 1) + 5, 3, 3); // between two rows, and a speck: dust
    expect(clean(g).marks).toHaveLength(168 + 2 + 3);
  });
  it('survives a blank picture', () => expect(clean({ w: 300, h: 300, px: new Uint8ClampedArray(90000).fill(255) }).letters).toBe(0));
  it('turns full circle', () => { const g = page(700, 700); expect(rotate(rotate(g, 1), 3).px).toEqual(g.px); });
});

it('does not take a range for a date', () => {
  expect(extractDate('HEMOGLOBIN 9.1 gm/dl 11.5-15.5')).toBeNull();
  expect(extractDate('Date : 14/01/2025')).toBe('2025-01-14'); expect(extractDate('14-Jan-2025')).toBe('2025-01-14'); expect(extractDate('Date 14 Jan, 2025')).toBe('2025-01-14');
});

it('crisp leaves plain paper alone and makes a soft edge stronger', () => {
  const w = 20, h = 8, make = (f: (x: number) => number) => ({ w, h, px: Uint8ClampedArray.from({ length: w * h }, (_, i) => f(i % w)) });
  expect(new Set(crisp(make(() => 200)).px)).toEqual(new Set([200]));
  const edge = crisp(make(x => x < 10 ? 80 : 180)).px;
  expect(edge[3 * w + 8]).toBeLessThan(80);
  expect(edge[3 * w + 11]).toBeGreaterThan(180);
});
