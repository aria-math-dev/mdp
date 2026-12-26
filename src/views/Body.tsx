import { Fragment, useRef, useState, type KeyboardEvent } from 'react';
import { Dots, Head, ResultRow, useApp, useT } from '../ctx';
import { REGION, TIER } from '../i18n';
import { ORGANS } from './organs';
import { latest, rank, TEST, worst, type Region, type Tier } from '../core/labs';

const FIGURE = 'M80 330c0-20-1-36 1-52 2-24 6-41 6-62 0-22-6-38-6-66l-12 66-9 60-4 54H27l9-92 14-96c4-20 14-31 32-36 18-5 25-8 26-16V76c-9-6-15-18-16-34-1-20 10-34 28-34s29 14 28 34c-1 16-7 28-16 34v14c1 8 8 11 26 16 18 5 28 16 32 36l14 96 9 92h-29l-4-54-9-60-12-66c0 28-6 44-6 66 0 21 4 38 6 62 2 16 1 32 1 52z';
const VESSELS = ['M172 134c8 20 11 44 15 74s8 66 11 112', 'M181 172c6 8 8 15 10 24M187 210c-5 9-5 18-4 28M192 246c6 9 8 18 9 28'];
// Later parts sit on top, so the smaller one of two neighbours wins the tap.
const ORDER: Region[] = ['blood', 'bones', 'lungs', 'brain', 'thyroid', 'kidneys', 'liver', 'pancreas', 'heart'];

/** The body with each part in its group's colour. Without `pick` it is only a picture. */
export function Figure({ tier, word, sel, pick }: { tier: (r: Region) => Tier | null; word?: (r: Region) => string; sel?: Region; pick?: (r: Region) => void }) {
  const { t, x } = useT();
  const tap = (r: Region) => pick && { role: 'button', tabIndex: 0, 'aria-pressed': sel === r, 'aria-label': `${x(REGION[r])}: ${word?.(r)}`,
  onClick: () => pick(r), onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(r); } } };
  const heat = (r: Region, k: Tier) => pick && r !== 'blood' && tier(r) === k && <g key={r} clipPath="url(#within)"><g className={`heat ${k}`} transform={ORGANS[r][1]}>{ORGANS[r][0].map(d => <path key={d} d={d} />)}</g></g>;
  return <svg viewBox="20 0 200 330" {...(pick ? { role: 'group', 'aria-label': t('body') } : { 'aria-hidden': true })}>
      <defs><linearGradient id="skin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" className="skin-a" /><stop offset=".5" className="skin-b" /><stop offset="1" className="skin-a" /></linearGradient>
        <filter id="round" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b" /><feDiffuseLighting in="b" surfaceScale="3.2" diffuseConstant="1.15" lightingColor="#fff" result="l"><feDistantLight azimuth="235" elevation="52" /></feDiffuseLighting><feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1" k2=".12" result="c" /><feComposite in="c" in2="SourceAlpha" operator="in" /></filter><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".84" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient><mask id="edge" maskUnits="userSpaceOnUse" x="20" y="0" width="200" height="330"><rect x="20" width="200" height="330" fill="url(#fade)" /></mask><clipPath id="within"><path d={FIGURE} /></clipPath></defs>
      <g mask="url(#edge)"><path className="figure" d={FIGURE} fill="url(#skin)" />
      {/* Warmth around the parts that need care, brightest where it is urgent. Only on the map itself; the moving pictures stay light. */}
      {ORDER.map(r => heat(r, 'improve'))}
      {ORDER.map(r => <Fragment key={r}>{heat(r, 'urgent')}<g className={`organ ${tier(r) ?? 'none'} ${sel === r ? 'sel' : ''}`} {...tap(r)}>
        {r === 'blood' ? VESSELS.map((d, i) => <path key={d} className="vessel" d={d} strokeWidth={i ? 2.5 : 5} />)
          : <g className="solid" transform={ORGANS[r][1]}>{ORGANS[r][0].map(d => <path key={d} d={d} />)}</g>}</g></Fragment>)}</g>
    </svg>;
}

export const Body = () => { const { t } = useT(); return <><Head title={t('body')} sub={t('bodyWhy')} /><BodyMap /></>; };

/** `calm`: open on a part that is not urgent, where the page has already said what is. */
export function BodyMap({ calm = false }: { calm?: boolean }) {
  const { data, person } = useApp(), { t, x } = useT();
  const list = latest(data.reports, person);
  const by = (r: Region) => list.filter(q => TEST[q.test].region === r);
  const tier = (r: Region) => worst(by(r).map(q => q.tier));
  const word = (r: Region) => { const k = tier(r); return k ? x(TIER[k]) : t(by(r).length ? 'notJudged' : 'notTested'); };
  const sorted = [...ORDER].sort((a, b) => rank(tier(b)) - rank(tier(a)));
  const [sel, setSel] = useState<Region>((calm && sorted.find(r => tier(r) && tier(r) !== 'urgent')) || sorted[0]), out = useRef<HTMLElement>(null);
  const pick = (r: Region) => { setSel(r); requestAnimationFrame(() => out.current?.scrollIntoView({ block: 'nearest' })); };
  return <div className="bodymap">
      <Figure tier={tier} word={word} sel={sel} pick={pick} />
      <div>
        <section ref={out} className="part" aria-live="polite"><h3 className="big">{x(REGION[sel])}</h3>{tier(sel) === 'urgent' && <p className="now">{t('callNow')}</p>}{by(sel).length ? <ul className="results">{by(sel).map(r => <ResultRow key={r.test} r={r} />)}</ul> : <p className="muted">{t('notTested')}</p>}</section>
        <div className="regions">{sorted.map(r => { const k = tier(r); return <button key={r} aria-pressed={sel === r} onClick={() => pick(r)}><Dots tier={k} /><span><b>{x(REGION[r])}</b><small>{word(r)}</small></span></button>; })}</div>
      </div>
    </div>;
}
