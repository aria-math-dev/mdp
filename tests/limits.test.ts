import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { bigReport, LIMIT } from '../src/core/limits';
import { extract } from '../src/core/extract';

describe('files that are too big', () => {
  it('lets real reports in and keeps huge ones out', () => {
    const f = (size: number, type: string) => bigReport({ size, type });
    expect([f(12e6, 'image/jpeg'), f(LIMIT.report, 'application/pdf'), f(4000, 'text/plain')]).toEqual([false, false, false]);
    expect([f(LIMIT.report + 1, 'image/jpeg'), f(LIMIT.text + 1, 'text/plain'), f(5e9, '')]).toEqual([true, true, true]);
  });
  it('reads the longest text allowed without freezing', () => {
    const line = 'Haemoglobin 13.4 g/dL 13.0 - 17.0\n', t = performance.now();
    expect(extract(line.repeat(LIMIT.text / line.length)).results[0].value).toBe(13.4);
    expect(performance.now() - t).toBeLessThan(5000);
  });
});
describe('security headers', () => {
  it('are sent for every page', () => {
    const [{ source, headers }] = JSON.parse(readFileSync('vercel.json', 'utf8')).headers, h = Object.fromEntries(headers.map((q: { key: string; value: string }) => [q.key, q.value]));
    expect(source).toBe('/(.*)'); expect(h['Content-Security-Policy']).toBe("frame-ancestors 'none'"); expect(h['X-Content-Type-Options']).toBe('nosniff');
  });
});
