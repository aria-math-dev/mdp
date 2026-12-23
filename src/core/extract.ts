/**
 * Turns report text into numbers. It only proposes: the review screen always asks the
 * person to compare every row with the paper before anything is saved.
 */
import { DRUGS } from './meds';
import { TESTS, type LabTest } from './labs';
import { isDate, today } from './dates';
import type { DocKind } from './types';

export interface Found { test: string; value: number; refLo?: number; refHi?: number; unsure: boolean; line: string }
export interface Extracted { kind: DocKind; date: string | null; results: Found[]; drugs: string[] }

const NUM = String.raw`\d[\d,]*(?:\.\d+)?|\.\d+`;
const num = (s: string) => parseFloat(s.replace(/,/g, ''));
const round = (n: number) => parseFloat(n.toPrecision(5));

// Lines that name a test but hold a different measurement.
const NOT = /urine|urinary|ratio|non[\s-]*hdl|ioni[sz]ed|average\s*glucose|estimated\s*avg|mean\s*(platelet|corpuscular)|\bmch|\bmpv|microalbumin|\bvldl|conjugated|free\s*t|antibod/i;

function units(t: LabTest, tail: string): number | null {
  for (const [re, f] of t.units) if (re.test(tail)) return f;
  return null;
}

/** Reads "value unit range" from the text after the test name. */
function readTail(t: LabTest, tail: string): Omit<Found, 'test' | 'line'> | null {
  const s = tail.replace(/^\s*[([][^)\]]*[)\]]/, ' ');
  // Powers of ten belong to the unit, not to the numbers.
  const bare = s.replace(/(x\s*)?10\s*[\^*]\s*\d+|10[³⁹]|x\s*10\s*[39]\b|1\.73/gi, m => ' '.repeat(m.length));
  const range = new RegExp(`(${NUM})\\s*(?:-|–|—|to)\\s*(${NUM})`, 'i').exec(bare);
  const upto = range ? null : new RegExp(`(?:<=?|≤|up\\s*to|less\\s*than|upto|below)\\s*(${NUM})`, 'gi');
  const from = range ? null : new RegExp(`(?:>=?|≥|more\\s*than|above)\\s*(${NUM})`, 'gi');
  const rest = range ? bare.slice(0, range.index) + ' '.repeat(range[0].length) + bare.slice(range.index + range[0].length) : bare;
  const first = new RegExp(NUM).exec(rest);
  if (!first) return null;
  const v = num(first[0]);
  const after = first.index + first[0].length;
  let lo: number | undefined, hi: number | undefined;
  if (range) { lo = num(range[1]); hi = num(range[2]); if (lo >= hi) lo = hi = undefined; }
  else {
    for (const m of bare.matchAll(upto!)) if (m.index >= after) { hi = num(m[1]); break; }
    for (const m of bare.matchAll(from!)) if (m.index >= after) { lo = num(m[1]); break; }
  }
  const okay = (x: number) => x >= t.plausible[0] && x <= t.plausible[1];
  let f = units(t, s.slice(after)) ?? units(t, s), unsure = f == null || !!range && range.index < first.index;
  if (f == null || !okay(v * f)) {
    // No usable unit: accept only if exactly one known unit gives a possible value.
    const fits = [...new Set(t.units.map(u => u[1]))].filter(x => okay(v * x));
    if (okay(v) && f == null) f = 1;
    else if (fits.length === 1) f = fits[0];
    else return null;
    unsure = true;
  }
  if (/[<>]\s*$/.test(rest.slice(0, first.index))) unsure = true;
  return { value: round(v * f), refLo: lo == null ? undefined : round(lo * f), refHi: hi == null ? undefined : round(hi * f), unsure };
}

export function extractResults(text: string): Found[] {
  const lines = text.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim());
  const out = new Map<string, Found>();
  lines.forEach((line, i) => {
    if (!line || NOT.test(line)) return;
    const bp = /\b(?:b\.?p\.?|blood\s*pressure)\b\D{0,20}(\d{2,3})\s*\/\s*(\d{2,3})/i.exec(line);
    if (bp) {
      const [s, d] = [+bp[1], +bp[2]];
      if (s > d && !out.has('sys')) {
        out.set('sys', { test: 'sys', value: s, unsure: false, line });
        out.set('dia', { test: 'dia', value: d, unsure: false, line });
      }
      return;
    }
    for (const t of TESTS) {
      const m = t.match.exec(line);
      if (!m) continue;
      let tail = line.slice(m.index + m[0].length);
      if (!/\d/.test(tail.replace(/^\s*\([^)]*\)/, '')) && /^[<>]?\s*[\d.]/.test(lines[i + 1] ?? '')) tail += ' ' + lines[i + 1];
      const r = out.has(t.id) ? null : readTail(t, tail);
      if (r) out.set(t.id, { test: t.id, line, ...r });
      break; // TESTS is ordered so the most specific name wins
    }
  });
  return [...out.values()];
}

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
/** Indian reports write day first. */
export function extractDate(text: string): string | null {
  const found: { d: string; score: number }[] = [];
  for (const line of text.split('\n')) {
    if (/birth|\bdob\b/i.test(line)) continue;
    const re = /\b(\d{1,2})[\s/.-]+(\d{1,2}|[a-z]{3,9})[\s/.,-]+(\d{4}|\d{2})\b|\b(\d{4})-(\d{2})-(\d{2})\b/gi;
    for (const m of line.matchAll(re)) {
      const mon = m[2] && /[a-z]/i.test(m[2]) ? MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1 : +(m[2] ?? m[5]);
      const y = m[4] ? +m[4] : m[3].length === 2 ? 2000 + +m[3] : +m[3];
      const s = `${y}-${String(mon).padStart(2, '0')}-${(m[1] ?? m[6]).padStart(2, '0')}`;
      if (isDate(s) && s <= today() && y > 1990)
        found.push({ d: s, score: /collect|sample|drawn/i.test(line) ? 2 : /date|report/i.test(line) ? 1 : 0 });
    }
  }
  return found.sort((a, b) => b.score - a.score)[0]?.d ?? null;
}

export const findDrugs = (text: string) =>
  DRUGS.filter(d => d.names.some(n => new RegExp(`\\b${n.replace(/[-\s]/g, '[-\\s]?')}`, 'i').test(text))).map(d => d.id);

export function extract(text: string): Extracted {
  const results = extractResults(text), drugs = findDrugs(text);
  const rx = /\brx\b|prescri|\btab(let)?\b|\bcap(sule)?\b|\bsyp\b|\b[01]\s*-\s*[01]\s*-\s*[01]\b/i.test(text);
  const kind: DocKind = results.length >= 2 || (results.length && !rx) ? 'lab' : drugs.length || rx ? 'prescription' : 'other';
  return { kind, date: extractDate(text), results, drugs };
}

export type Progress = (step: 'reading' | 'recognising') => void;

/** File -> text, entirely on this device. */
export async function fileToText(file: File, onProgress?: Progress): Promise<string> {
  if (file.type.startsWith('text/')) return file.text();
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    onProgress?.('reading');
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default;
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages: string[] = [];
    for (let n = 1; n <= Math.min(doc.numPages, 20); n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      // Rebuild table rows: pieces at the same height belong to one line.
      const rows: { y: number; parts: { x: number; s: string }[] }[] = [];
      for (const it of items) if ('str' in it && it.str.trim()) {
        const [x, y] = [it.transform[4], it.transform[5]];
        let row = rows.find(r => Math.abs(r.y - y) < 4);
        if (!row) rows.push(row = { y, parts: [] });
        row.parts.push({ x, s: it.str });
      }
      pages.push(rows.sort((a, b) => b.y - a.y).map(r => r.parts.sort((a, b) => a.x - b.x).map(p => p.s).join(' ')).join('\n'));
    }
    const text = pages.join('\n');
    if (text.replace(/\s/g, '').length > 40) return text;
    // A scanned PDF has pictures instead of text.
    const shots: Blob[] = [];
    for (let n = 1; n <= Math.min(doc.numPages, 5); n++) {
      const page = await doc.getPage(n), viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width; canvas.height = viewport.height;
      await page.render({ canvas, viewport }).promise;
      shots.push(await new Promise<Blob>((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('canvas')))));
    }
    return ocr(shots, onProgress);
  }
  if (file.type.startsWith('image/')) return ocr([file], onProgress);
  throw new Error('type');
}

async function ocr(images: Blob[], onProgress?: Progress) {
  onProgress?.('recognising');
  const { createWorker } = await import('tesseract.js');
  const dir = new URL('ocr/', document.baseURI).href;
  const w = await createWorker('eng', 1, {
    workerPath: `${dir}worker.min.js`, corePath: dir, langPath: dir, workerBlobURL: false, cacheMethod: 'none',
  });
  try {
    await w.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '6' as never });
    const out: string[] = [];
    for (const i of images) out.push((await w.recognize(i)).data.text);
    return out.join('\n');
  } finally { await w.terminate(); }
}
