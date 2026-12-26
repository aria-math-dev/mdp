import { useEffect, useRef, useState } from 'react';
import { Dots, fmt, rangeText, useT } from '../ctx';
import { drift, healthyRange, type LabTest, type Reading } from '../core/labs';
import { TIER } from '../i18n';
import { parse } from '../core/dates';
import type { Profile } from '../core/types';

const H = 130, TOP = 14, BOTTOM = 24, LEFT = 8, RIGHT = 14;

/** One test over time. The shaded band is the healthy range; tap a dot to read it. */
export function Trend({ test, list, person }: { test: LabTest; list: Reading[]; person: Profile }) {
  const { t, x, day } = useT();
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(300), [sel, setSel] = useState(list.length - 1);
  useEffect(() => { const ro = new ResizeObserver(e => setW(e[0].contentRect.width)); ro.observe(box.current!); return () => ro.disconnect(); }, []);
  const cur = list[Math.min(sel, list.length - 1)], last = list[list.length - 1];
  const [lo, hi] = last.tier ? healthyRange(last, person, last.date) : [null, null];
  const vs = [...list.map(r => r.value), ...(lo != null ? [lo] : []), ...(hi != null ? [hi] : [])];
  const min = Math.min(...vs), max = Math.max(...vs), pad = (max - min || max || 1) * 0.12;
  const y = (v: number) => TOP + (H - TOP - BOTTOM) * (1 - (v - min + pad) / (max - min + 2 * pad));
  const t0 = +parse(list[0].date), t1 = +parse(last.date), X = (r: Reading) => t1 === t0 ? w / 2 : LEFT + (w - LEFT - RIGHT) * (+parse(r.date) - t0) / (t1 - t0);
  const yTop = hi != null ? y(hi) : TOP - 8, yBot = lo != null ? y(lo) : H - BOTTOM + 6;
  const range = rangeText([lo, hi]), way = list.length > 1 && last.tier ? drift(list[list.length - 2].value, last.value, [lo, hi]) : null;

  return <article className="trend" ref={box}>
    <div className="line"><h3>{x(test.name)}</h3><span className="value">{fmt(cur.value)} <small>{test.unit}</small></span></div>
    <p className="meta">{cur.tier && <><Dots tier={cur.tier} /><span>{x(TIER[cur.tier])}</span></>}<span>{day(cur.date)}</span>{range && <span>{t('healthy')} {range}</span>}</p>
    {list.length > 1 && <p className={`way ${way ?? ''}`}>{way && <b>{t(way)}</b>}<span>{list.slice(-4).map(r => fmt(r.value)).join(' → ')}</span></p>}
    {list.length > 1 ? <svg width={w} height={H} role="group" aria-label={x(test.name)}>
      {range && <rect className="band" x="0" width={w} y={yTop} height={Math.max(yBot - yTop, 2)} />}
      <polyline points={list.map(r => `${X(r)},${y(r.value)}`).join(' ')} />
      {list.map((r, i) => <g key={r.reportId} tabIndex={0} role="button" aria-label={`${day(r.date)}: ${fmt(r.value)} ${test.unit}`} onPointerEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(i)}>
        <circle cx={X(r)} cy={y(r.value)} r="20" fill="transparent" /><circle className={`dot ${r.tier ?? 'none'}`} cx={X(r)} cy={y(r.value)} r={r === cur ? 7 : 5} /></g>)}
      <text x={LEFT} y={H - 5}>{day(list[0].date)}</text><text x={w - RIGHT} y={H - 5} textAnchor="end">{day(last.date)}</text>
    </svg> : <p className="muted">{t('oneReading')}</p>}
  </article>;
}
