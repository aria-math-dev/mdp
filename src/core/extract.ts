/**
 * Turns report text into numbers. It only proposes: the review screen always asks the
 * person to compare every row with the paper before anything is saved.
 */
import { findDrugs } from './meds';
import { TEST, TESTS, type LabTest } from './labs';
import { isDate, today } from './dates';
import { clean, crisp, DOUBT, restorePoints, rotate, type Box, type Gray } from './photo';
import type { DocKind } from './types';

export interface Found { test: string; value: number; refLo?: number; refHi?: number; unsure: boolean; line: string; /** the number as it was read, before units, such as "1.00" */ seen?: string; /** the same number read again by itself, when that gave something else */ alone?: string; /** that line of the photo, as a picture */ pic?: string }
export interface Extracted { kind: DocKind; date: string | null; dateUnsure?: boolean; results: Found[]; drugs: string[] }

const NUM = String.raw`\d[\d,]*(?:\.\d+)?|\.\d+`;
const num = (s: string) => parseFloat(s.replace(/,/g, ''));
// Five figures hide the noise of unit conversion. Counts such as platelets are longer, and keep every digit.
const round = (n: number) => n >= 10000 ? Math.round(n) : parseFloat(n.toPrecision(5));

// Lines that name a test but hold a different measurement. "Filtration", "saturation" and "generation" are not ratios.
const NOT = /urine|urinary|ratio(?!n)|non[\s-]*hdl|ioni[sz]ed|average\s*glucose|estimated\s*avg|mean\s*(platelet|corpuscular)|\bmch|\bmpv|microalbumin|\bvldl|conjugated|free\s*t|antibod|di-?hydroxy|1\s*,\s*25\b/i;

// Numbers that are not the result: "3rd generation", "2 hrs", "08:30", "12/05/2024", "12 May 2024". Never a bare "h", which labs print beside a high result.
const ASIDE = /\b\d(?:st|nd|rd|th)\s*gen\w*|\b(?:\d{1,2}\s*-\s*)?\d{1,2}(?:\.\d+)?\s*-?\s*(?:hrs?|hours?)\b|\b\d{1,2}:\d{2}\b|\b\d{1,2}([/.-])\d{1,2}\1(?:\d{4}|\d{2})\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[\s-]*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,-]*\d{4}\b/gi;
const blank = (m: string) => ' '.repeat(m.length);

function units(t: LabTest, tail: string): number | null {
  for (const [re, f] of t.units) if (re.test(tail)) return f;
  return null;
}

/** Reads "value unit range" from the text after the test name. */
function readTail(t: LabTest, tail: string): Omit<Found, 'test' | 'line'> | null {
  const s = tail.replace(/^\s*[([][^)\]]*[)\]]/, ' ');
  // Powers of ten belong to the unit, not to the numbers.
  const bare = s.replace(/(x\s*)?10\s*[\^*]\s*\d+|10[³⁹]|x\s*10\s*[39]\b|(?:\/|per)\s*1\.73|1\.73\s*(?=m\s*(?:[²2^?]|\b)|sq)/gi, blank).replace(ASIDE, blank);
  const range = new RegExp(`(${NUM})\\s*(?:-|–|—|to)\\s*(${NUM})`, 'i').exec(bare);
  const upto = range ? null : new RegExp(`(?:<=?|≤|up\\s*to|less\\s*than|upto|below)\\s*(${NUM})`, 'gi');
  const from = range ? null : new RegExp(`(?:>=?|≥|more\\s*than|above)\\s*(${NUM})`, 'gi');
  const rest = range ? bare.slice(0, range.index) + ' '.repeat(range[0].length) + bare.slice(range.index + range[0].length) : bare;
  const first = new RegExp(NUM).exec(rest);
  if (!first) return null;
  // "mg/dL Normal < 150" with nothing before it: the result itself was not read, and a limit must never stand in for it.
  const lead = rest.slice(0, first.index);
  if (/less\s*than|more\s*than|below|above|up\s*to\s*$/i.test(lead) || /[<>≤≥]=?\s*$/.test(lead) && /[a-z]{2}/i.test(lead)) return null;
  const v = num(first[0]);
  const after = first.index + first[0].length;
  let lo: number | undefined, hi: number | undefined;
  if (range) { lo = num(range[1]); hi = num(range[2]); if (lo >= hi) lo = hi = undefined; }
  else {
    for (const m of bare.matchAll(upto!)) if (m.index >= after) { hi = num(m[1]); break; }
    for (const m of bare.matchAll(from!)) if (m.index >= after) { lo = num(m[1]); break; }
  }
  const okay = (x: number) => x >= t.plausible[0] && x <= t.plausible[1];
  // HbA1c in mmol/mol is not a multiple of the % figure. No "seen": re-reading it alone scales in proportion. Always to be checked.
  if (t.id === 'hba1c' && /mmol\s*\/\s*mol/i.test(s)) {
    const pct = (x?: number) => x == null ? undefined : Math.round((x / 10.929 + 2.15) * 10) / 10;
    return okay(pct(v)!) ? { value: pct(v)!, refLo: pct(lo), refHi: pct(hi), unsure: true } : null;
  }
  let f = units(t, s.slice(after)) ?? units(t, s), unsure = f == null || !!range && range.index < first.index;
  if (f != null && !okay(v * f) && v * f > t.plausible[1] && v * f <= t.plausible[1] * 100 && units(t, s.slice(after, after + 14)) === f) {
    // The unit is printed right behind it, so another unit is no explanation. A point was probably lost: show it as read, to be put right.
    unsure = true;
  } else if (f == null || !okay(v * f)) {
    // No usable unit: accept only if exactly one known unit gives a possible value.
    const fits = [...new Set(t.units.map(u => u[1]))].filter(x => okay(v * x));
    if (okay(v) && f == null) f = 1;
    else if (fits.length === 1) f = fits[0];
    else return null;
    unsure = true;
  }
  if (/[<>]\s*$/.test(rest.slice(0, first.index))) unsure = true;
  return { seen: first[0], value: round(v * f), refLo: lo == null ? undefined : round(lo * f), refHi: hi == null ? undefined : round(hi * f), unsure };
}

export function extractResults(text: string): Found[] {
  const marked = text.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()), lines = marked.map(l => l.replaceAll(DOUBT, ''));
  const out = new Map<string, Found>();
  lines.forEach((line, i) => {
    if (!line || NOT.test(line)) return;
    const bp = /\b(?:b\.?p\.?|blood\s*pressure)\b\D{0,20}(\d{2,3})\s*\/\s*(\d{2,3})/i.exec(line);
    if (bp) {
      const [s, d] = [+bp[1], +bp[2]];
      if (s > d && !out.has('sys')) {
        out.set('sys', { test: 'sys', value: s, unsure: marked[i].includes(DOUBT), line });
        out.set('dia', { test: 'dia', value: d, unsure: marked[i].includes(DOUBT), line });
      }
      return;
    }
    for (const t of TESTS) {
      const m = t.match.exec(line);
      if (!m) continue;
      let tail = line.slice(m.index + m[0].length);
      if (!/\d/.test(tail.replace(/^\s*\([^)]*\)/, '').replace(ASIDE, '')) && /^[<>]?\s*[\d.]/.test(lines[i + 1] ?? '')) tail += ' ' + lines[i + 1];
      const r = out.has(t.id) ? null : readTail(t, tail);
      if (r) out.set(t.id, { test: t.id, line, ...r, unsure: r.unsure || new RegExp(`^\\D*\\d[^\\s${DOUBT}]*${DOUBT}`).test(marked[i].slice(m.index + m[0].length).replace(ASIDE, '')) });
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
      // "11.5-15.5" is a range: a date keeps one separator throughout.
      if (m[2] && /\d/.test(m[2]) && new Set(m[0].replace(/[\d\s]/g, '')).size > 1) continue;
      const y = m[4] ? +m[4] : m[3].length === 2 ? 2000 + +m[3] : +m[3];
      const s = `${y}-${String(mon).padStart(2, '0')}-${(m[1] ?? m[6]).padStart(2, '0')}`;
      if (isDate(s) && s <= today() && y > 1990)
        found.push({ d: s, score: /collect|sample|drawn/i.test(line) ? 2 : /date|report/i.test(line) ? 1 : 0 });
    }
  }
  return found.sort((a, b) => b.score - a.score)[0]?.d ?? null;
}

export function extract(text: string): Extracted {
  const results = extractResults(text), drugs = findDrugs(text);
  const rx = /\brx\b|prescri|\btab(let)?\b|\bcap(sule)?\b|\bsyp\b|\b[01]\s*-\s*[01]\s*-\s*[01]\b/i.test(text);
  const kind: DocKind = results.length >= 2 || (results.length && !rx) ? 'lab' : drugs.length || rx ? 'prescription' : 'other';
  return { kind, date: extractDate(text), results, drugs };
}

export type Progress = (step: 'reading' | 'recognising') => void;

/** Tests nearly always printed with a decimal point. */
const POINTED = /^(hb|hba1c|creat|uric|k|ca|bili|tsh|vitd)$/;

/** Whether reading a number by itself gave another one. Alone it may lose its point, which the whole line kept, but not gain one. */
export const differs = (seen: string, alone: string) => num(seen) !== num(alone) && !(seen.includes('.') && !alone.includes('.') && seen.replace(/\D/g, '') === alone.replace(/\D/g, ''));

/** Two readings of one photo. A number is trusted only when both agree. */
export function merge(a: Extracted, b: Extracted): Extracted {
  const point = (n?: number) => n != null && !Number.isInteger(n), dotted = (f: Found) => point(f.value) || !!f.seen?.includes('.');
  const ranged = (f: Found) => f.refHi != null && (f.refLo == null || f.refLo < f.refHi);
  const results = [...new Set([...a.results, ...b.results].map(r => r.test))].map(id => {
    const p = a.results.find(r => r.test === id), q = b.results.find(r => r.test === id);
    const one = !p || !q ? (p ?? q)! : p.unsure && !q.unsure || !dotted(p) && dotted(q) ? q : p, other = one === p ? q : p;
    const range = !ranged(one) && other && ranged(other) || other && point(other.refHi) && !point(one.refHi) ? other : one;
    // Labs print a result with the same decimals as its range, so a bare number may have lost its point.
    const lost = !dotted(one) && (POINTED.test(id) || point(range.refLo) || point(range.refHi));
    // Read by itself a number has no neighbours to mislead the reader. If both photos then agree on another one, that is proposed, and always to be checked.
    const again = one.alone && one.alone === (other?.alone ?? other?.seen) && one.seen ? round(one.value / num(one.seen) * num(one.alone)) : null;
    const better = again != null && Number.isFinite(again) && again >= TEST[id].plausible[0] && again <= TEST[id].plausible[1];
    return { ...one, ...(better ? { value: again!, seen: one.alone } : {}), refLo: range?.refLo, refHi: range?.refHi, unsure: !other || other.value !== one.value || p!.unsure && q!.unsure || lost || !!p?.alone || !!q?.alone };
  });
  const more = a.results.length >= b.results.length ? a : b;
  return { kind: more.kind, date: a.date ?? b.date, dateUnsure: !a.date || a.date !== b.date, results, drugs: [...new Set([...a.drugs, ...b.drugs])] };
}


/** File -> proposed numbers, entirely on this device. */
export async function readFile(file: File, onProgress?: Progress): Promise<Extracted> {
  if (file.type.startsWith('text/')) return extract(await file.text());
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
    if (text.replace(/\s/g, '').length > 40) return extract(text);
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

async function toGray(image: Blob): Promise<Gray> {
  const pic = await createImageBitmap(image), k = 2600 / Math.max(pic.width, pic.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(pic.width * k); canvas.height = Math.round(pic.height * k);
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.imageSmoothingQuality = 'high';
  c.drawImage(pic, 0, 0, canvas.width, canvas.height); pic.close();
  const { data } = c.getImageData(0, 0, canvas.width, canvas.height), px = new Uint8ClampedArray(data.length / 4);
  for (let i = 0; i < px.length; i++) px[i] = data[i * 4] * .3 + data[i * 4 + 1] * .59 + data[i * 4 + 2] * .11;
  return crisp({ w: canvas.width, h: canvas.height, px });
}

function toBlob({ w, h, px }: Gray): Promise<Blob> {
  const canvas = document.createElement('canvas'), pic = new ImageData(w, h);
  canvas.width = w; canvas.height = h;
  for (let i = 0; i < px.length; i++) { pic.data[i * 4] = pic.data[i * 4 + 1] = pic.data[i * 4 + 2] = px[i]; pic.data[i * 4 + 3] = 255; }
  canvas.getContext('2d')!.putImageData(pic, 0, 0);
  return new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('canvas'))));
}

/** Words the reader returns, joined back into rows. */
interface Page { blocks: { paragraphs: { lines: { words: { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }[] }[] }[] }[] | null }
export const rowsOf = (page: Page, marks: Parameters<typeof restorePoints>[2]) =>
  (page.blocks ?? []).flatMap(b => b.paragraphs).flatMap(p => p.lines)
    .map(l => l.words.map(w => restorePoints(w.text, w.bbox, marks)).join(' ')).join('\n')
    // Common slips in units and names.
    .replace(/\b[uµp][l1I]U\s*\/\s*m/g, 'uIU/m').replace(/\bHbA[l1I]c/gi, 'HbA1c');

/** The words of one line cut from the photo and set closer together, so the line fits a phone. */
function strip(g: Gray, words: Box[]): string {
  const y0 = Math.max(0, Math.min(...words.map(b => b.y0)) - 8), y1 = Math.min(g.h, Math.max(...words.map(b => b.y1)) + 8), h = Math.ceil(y1 - y0), gap = 14;
  const cuts = words.map((b, i) => {
    const a = i ? Math.max(0, (b.x0 - words[i - 1].x1) / 2) : h, z = words[i + 1] ? Math.max(0, (words[i + 1].x0 - b.x1) / 2) : h;
    const x0 = Math.max(0, Math.floor(b.x0 - Math.min(a, h * .5))), x1 = Math.min(g.w, Math.ceil(b.x1 + Math.min(z, h * .5)));
    return [x0, Math.max(1, x1 - x0)];
  });
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!;
  canvas.width = cuts.reduce((s, q) => s + q[1] + gap, -gap); canvas.height = h; c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, h);
  let at = 0;
  for (const [x0, w] of cuts) {
    const pic = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = g.px[(Math.floor(y0) + y) * g.w + x0 + x] ?? 255, o = (y * w + x) * 4; pic.data[o] = pic.data[o + 1] = pic.data[o + 2] = v; pic.data[o + 3] = 255; }
    c.putImageData(pic, at, 0); at += w + gap;
  }
  return canvas.toDataURL('image/jpeg', .85);
}

/** One word cut out, with white around it and letters of a good size. */
function cut(g: Gray, b: Box): Promise<Blob> {
  const m = 5, x0 = Math.max(0, Math.floor(b.x0) - m), y0 = Math.max(0, Math.floor(b.y0) - m), w = Math.min(g.w, Math.ceil(b.x1) + m) - x0, h = Math.min(g.h, Math.ceil(b.y1) + m) - y0, k = 52 / h, pad = 20;
  const small = document.createElement('canvas'), pic = new ImageData(w, h), big = document.createElement('canvas');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; pic.data[o] = pic.data[o + 1] = pic.data[o + 2] = g.px[(y0 + y) * g.w + x0 + x]; pic.data[o + 3] = 255; }
  small.width = w; small.height = h; small.getContext('2d')!.putImageData(pic, 0, 0);
  big.width = Math.round(w * k) + pad * 2; big.height = 52 + pad * 2; const c = big.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, big.width, big.height); c.imageSmoothingQuality = 'high'; c.drawImage(small, pad, pad, Math.round(w * k), 52);
  return new Promise((ok, no) => big.toBlob(q => q ? ok(q) : no(new Error('canvas'))));
}

/** Darkness limit and letter height for each reading. */
export const PASSES = [[.78, 22], [.62, 28]] as const;

async function ocr(images: Blob[], onProgress?: Progress): Promise<Extracted> {
  onProgress?.('recognising');
  const { createWorker } = await import('tesseract.js');
  const dir = new URL('ocr/', document.baseURI).href;
  const w = await createWorker('eng', 1, {
    workerPath: `${dir}worker.min.js`, corePath: dir, langPath: dir, workerBlobURL: false, cacheMethod: 'none',
  });
  try {
    await w.setParameters({ tessedit_pageseg_mode: '6' as never });
    const read = async (g: Gray, pass: number) => {
      const c = clean(g, ...PASSES[pass]);
      if (c.letters < 12) return { c, text: '', show: () => undefined, again: async () => new Map<string, string>() }; // not a page of text
      const page = (await w.recognize(await toBlob(c.img), {}, { blocks: true })).data as Page, text = rowsOf(page, c.marks);
      const boxes = (page.blocks ?? []).flatMap(b => b.paragraphs).flatMap(p => p.lines).map(l => l.words.map(q => q.bbox));
      const rows = text.split('\n').map(l => l.replaceAll(DOUBT, '').replace(/\s+/g, ' ').trim());
      const show = (line: string) => { const i = rows.indexOf(line); return i < 0 || !boxes[i]?.length ? undefined : strip(c.raw, boxes[i]); };
      /** Reads each proposed number once more, by itself. Returns the lines where that gave a different one. */
      const again = async () => {
        const out = new Map<string, string>(); await w.setParameters({ tessedit_pageseg_mode: '7' as never, tessedit_char_whitelist: '0123456789.,<>' });
        for (const r of extractResults(text)) {
          const i = rows.indexOf(r.line), words = text.split('\n')[i]?.split(' ') ?? [], j = words.findIndex(q => /^[<>]?[\d.,]+$/.test(q) && q.replace(/[<>]/g, '') === r.seen);
          if (j < 0 || !boxes[i]?.[j] || words.length !== boxes[i].length) continue;
          const said = (await w.recognize(await cut(c.img, boxes[i][j]))).data.text.replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');
          if (/^\d[\d,]*(\.\d+)?$/.test(said) && differs(r.seen!, said)) out.set(r.line, said);
        }
        await w.setParameters({ tessedit_pageseg_mode: '6' as never, tessedit_char_whitelist: '' });
        return out;
      };
      return { c, text, show, again };
    };
    const texts = PASSES.map(() => [] as string[]), shows = PASSES.map(() => [] as ((line: string) => string | undefined)[]), alone = PASSES.map(() => new Map<string, string>());
    for (const i of images) {
      let g = await toGray(i), first = await read(g, 0);
      // Nothing found: the page may be on its side or upside down.
      if (!extractResults(first.text).length && first.c.letters > 40) for (const turns of first.c.sideways ? [1, 3] : [2]) {
        const turned = rotate(g, turns), again = await read(turned, 0);
        if (extractResults(again.text).length) { g = turned; first = again; break; }
      }
      const second = await read(g, 1);
      for (const [i, one] of [first, second].entries()) for (const [line, said] of await one.again()) alone[i].set(line, said);
      texts[0].push(first.text); shows[0].push(first.show); texts[1].push(second.text); shows[1].push(second.show);
    }
    const [a, b] = texts.map((t, i) => {
      const e = extract(t.join('\n'));
      for (const r of e.results) { r.alone = alone[i].get(r.line); for (const show of shows[i]) r.pic ??= show(r.line); }
      return e;
    });
    return merge(a, b);
  } finally { await w.terminate(); }
}
