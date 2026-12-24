import { useState } from 'react';
import { fmt, rangeText, useApp, useT } from '../ctx';
import { TIER } from '../i18n';
import { healthyRange, place, TEST, type Reading } from '../core/labs';

/** Where a result sits against its own healthy range: 0 is the bottom of the band, 1 the top. */
const level = (r: Reading, range: ReturnType<typeof healthyRange>) => {
  const p = place(r.value, range); if (!p) return null;
  return p.at < p.from ? -(p.from - p.at) / 34 : p.at > p.to ? 1 + (p.at - p.to) / 34 : (p.at - p.from) / (p.to - p.from);
};
/** The band is the middle third; far-out results stop just inside the edge. */
const height = (l: number) => Math.min(95, Math.max(5, 36 + l * 28));

/** Every latest result on one picture, against its own healthy range. Point at one, or tab to it, to read it. */
export function Glance({ list }: { list: Reading[] }) {
  const { person } = useApp(), { t, x, day } = useT();
  const rows = list.flatMap(r => { const range = healthyRange(r, person, r.date), l = r.tier ? level(r, range) : null; return l == null ? [] : [{ r, range, y: height(l) }]; });
  const [sel, setSel] = useState(0), cur = rows[Math.min(sel, rows.length - 1)];
  if (rows.length < 2) return null;
  return <div className="glance">
    <div className="plot"><div className="healthy"><small>{t('healthy')}</small></div>
      {rows.map(({ r, y }, i) => <button key={r.test} className={r.tier!} aria-pressed={cur.r === r} aria-label={`${x(TEST[r.test].name)} ${fmt(r.value)} ${TEST[r.test].unit}: ${x(TIER[r.tier!])}`}
        onPointerEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(i)}>
        <i className="stem" style={y > 64 ? { bottom: '64%', height: `${y - 64}%` } : y < 36 ? { bottom: `${y}%`, height: `${36 - y}%` } : { display: 'none' }} /><i className="knob" style={{ bottom: `${y}%` }} /></button>)}</div>
    <p className={`read ${cur.r.tier}`} aria-live="polite"><b>{x(TEST[cur.r.test].name)}</b><span className="value">{fmt(cur.r.value)} <small>{TEST[cur.r.test].unit}</small></span><small>{t('healthy')} {rangeText(cur.range)} · {day(cur.r.date)}</small></p>
  </div>;
}
