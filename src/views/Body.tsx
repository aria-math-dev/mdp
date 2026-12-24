import { useState } from 'react';
import { Dots, Head, ResultRow, useApp, useT } from '../ctx';
import { REGION, TIER } from '../i18n';
import { latest, rank, TEST, worst, type Region } from '../core/labs';

// Drawn facing you, so the liver (the person's right side) is on your left.
const PARTS: Record<Region, string[]> = {
  brain: ['M100 20c-17 0-28 10-28 24 0 11 8 18 17 18h22c9 0 17-7 17-18 0-14-11-24-28-24z'],
  thyroid: ['M97 96c-7-6-12 1-10 7 2 5 8 5 13 1 5 4 11 4 13-1 2-6-3-13-10-7z'],
  lungs: ['M91 126c-14 0-23 18-23 43 0 9 5 12 12 9l13-6z', 'M109 126c14 0 23 18 23 43 0 9-5 12-12 9l-5-3c2-10-2-18-6-22z'],
  heart: ['M107 182c-15-9-18-17-16-24 2-6 10-7 15-1 5-5 13-4 15 3 2 8-4 16-14 22z'],
  liver: ['M66 188c12-6 32-6 45 0-4 13-20 24-40 25-6-6-8-16-5-25z'],
  pancreas: ['M98 217c9-6 23-9 35-6 3 4 0 8-5 8-10 0-18 5-27 6-6 0-8-5-3-8z'],
  kidneys: ['M80 226c-9 0-12 9-11 17 1 9 8 13 13 9 4-4-1-8 0-13s5-13-2-13z', 'M120 228c9 0 12 9 11 17-1 9-8 13-13 9-4-4 1-8 0-13s-5-13 2-13z'],
  blood: ['M45 146c-5 18-8 40-9 58l-4 42 8 1 5-42c2-20 5-38 8-52z', 'M155 146c5 18 8 40 9 58l4 42-8 1-5-42c-2-20-5-38-8-52z'],
  bones: ['M76 352c-7 0-9 8-7 15 2 6 14 6 16 0 2-7-1-15-9-15z', 'M124 352c7 0 9 8 7 15-2 6-14 6-16 0-2-7 1-15 9-15z', 'M73 384h10l-1 58h-7z', 'M117 384h10l-2 58h-7z'],
};
const FIGURE = 'M100 8c-21 0-35 15-35 37 0 16 7 29 18 36v14c-4 10-27 12-39 21-12 8-15 25-18 45l-10 78c-2 14 0 25 6 27 7 2 10-7 12-19l17-84 5 40c2 20-1 34-3 52-4 30 0 60 6 88 3 20 1 36 4 58l6 48c1 9 24 9 25 0l3-60 3-90h0l3 90 3 60c1 9 24 9 25 0l6-48c3-22 1-38 4-58 6-28 10-58 6-88-2-18-5-32-3-52l5-40 17 84c2 12 5 21 12 19 6-2 8-13 6-27l-10-78c-3-20-6-37-18-45-12-9-35-11-39-21V81c11-7 18-20 18-36C135 23 121 8 100 8z';
const ORDER = Object.keys(PARTS) as Region[];

export function Body() {
  const { data, person } = useApp(), { t, x } = useT();
  const list = latest(data.reports, person);
  const by = (r: Region) => list.filter(q => TEST[q.test].region === r);
  const tier = (r: Region) => worst(by(r).map(q => q.tier));
  const sorted = [...ORDER].sort((a, b) => rank(tier(b)) - rank(tier(a)));
  const [sel, setSel] = useState<Region>(sorted[0]);
  return <><Head title={t('body')} sub={t('bodyWhy')} />
    <div className="bodymap">
      <svg viewBox="0 0 200 510" role="group" aria-label={t('body')}>
        <path className="figure" d={FIGURE} />
        {ORDER.map(r => <g key={r} className={`organ ${tier(r) ?? 'none'} ${sel === r ? 'sel' : ''}`} role="button" tabIndex={0} aria-pressed={sel === r}
          aria-label={`${x(REGION[r])}: ${tier(r) ? x(TIER[tier(r)!]) : t('notTested')}`} onClick={() => setSel(r)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(r); } }}>
          {PARTS[r].map(d => <path key={d} d={d} />)}</g>)}
      </svg>
      <div>
        <div className="regions">{sorted.map(r => { const k = tier(r); return <button key={r} aria-pressed={sel === r} onClick={() => setSel(r)}><Dots tier={k} /><span><b>{x(REGION[r])}</b><small>{k ? x(TIER[k]) : t('notTested')}</small></span></button>; })}</div>
        <section aria-live="polite"><h2>{x(REGION[sel])}</h2>{by(sel).length ? <ul className="results">{by(sel).map(r => <ResultRow key={r.test} r={r} />)}</ul> : <p className="muted">{t('notTested')}</p>}</section>
      </div>
    </div></>;
}
