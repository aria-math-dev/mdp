import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DEMO_PAGE, Dots, fmt, Icon, Mark, rangeText, useT } from '../ctx';
import { TIER, UI, type Key } from '../i18n';
import { healthyRange, judge, latest, place, TEST, TESTS, type Reading } from '../core/labs';
import { checkDrug, DRUG, DRUGS, isActive } from '../core/meds';
import { ILLNESS } from '../core/works';
import { sampleData } from '../core/sample';
import { ageYears, today } from '../core/dates';
import { Alerts } from './Meds';
import { Story } from './Story';
import { Signal } from './Signal';
import { install, isInstalled } from '../core/install';

/** [test, lowest, highest, step, first shown]. Everything else comes from the app's own rules. */
const TRY = [['hb', 5, 19, .1, 10.4], ['fbs', 40, 340, 1, 131], ['ldl', 40, 220, 1, 92]] as const;
const CUTS = 140;

/** Drag a number and the real three-tier rule answers. */
function TryNumber() {
  const { t, x } = useT(), [at, setAt] = useState(0), [values, setValues] = useState<number[]>(TRY.map(r => r[4]));
  const [woman] = useState(() => sampleData().profiles[1]), day = today();
  const [id, lo, hi, step] = TRY[at], test = TEST[id], value = values[at];
  const tierAt = (v: number) => judge({ test: id, value: v }, woman, day);
  const { tier, dir } = tierAt(value);
  const track = Array.from({ length: CUTS }, (_, i) => `var(--${tierAt(lo + (hi - lo) * (i + .5) / CUTS).tier}) ${i / CUTS * 100}% ${(i + 1) / CUTS * 100}%`).join();
  return <div className={`try ${tier}`}>
    <div className="choices" role="group">{TRY.map(([k], i) => <button key={k} aria-pressed={i === at} onClick={() => setAt(i)}>{x(TEST[k].name)}</button>)}</div>
    <div className="try-now"><span className="value">{fmt(value)} <small>{test.unit}</small></span><b><Dots tier={tier} />{tier && x(TIER[tier])}</b></div>
    <input type="range" min={lo} max={hi} step={step} value={value} aria-label={x(test.name)} aria-valuetext={`${fmt(value)} ${test.unit}, ${tier && x(TIER[tier])}`} style={{ '--track': `linear-gradient(90deg,${track})` } as object}
      onChange={e => setValues(q => q.map((v, i) => i === at ? +e.target.value : v))} />
    <small>{t('healthy')} {rangeText(healthyRange({ test: id, value }, woman, day))} {test.unit}</small>
    <p className="say">{tier === 'urgent' && <strong>{t('callNow')} </strong>}{tier === 'ok' ? t('fine') : x((dir === 'lo' ? test.lo : test.hi) ?? UI.callNow)}</p>
  </div>;
}

/** One sample person, three medicines, the real safety check. */
function TryMedicine() {
  const { x } = useT(), [data] = useState(sampleData), [id, setId] = useState('ibuprofen');
  const who = data.profiles[0], others = data.meds.filter(m => m.profileId === who.id && m.drug !== id && isActive(m));
  return <><div className="choices" role="group">{['ibuprofen', 'amoxicillin', 'paracetamol'].map(k => <button key={k} aria-pressed={k === id} onClick={() => setId(k)}>{x(DRUG[k].name)}</button>)}</div>
    <div className="answers" aria-live="polite"><Alerts list={checkDrug(DRUG[id], who, others, latest(data.reports, who))} /></div></>;
}

/** Lines of the printed report, worst first, as a doctor would mark it. */
const LINES = ['k', 'hba1c', 'fbs', 'creat', 'egfr', 'hb', 'na', 'tsh'];

const report = () => { const data = sampleData(), who = data.profiles[0], list = latest(data.reports, who); return { who, all: list, rows: LINES.flatMap(id => list.filter(r => r.test === id)) }; };
/** How far outside its healthy range a result sits, 0 to 1, on the same scale the app draws. */
const outside = (r: Reading, who: ReturnType<typeof report>['who']) => { const p = place(r.value, healthyRange(r, who, r.date)); return !p || r.tier === 'ok' ? 0 : r.tier === 'urgent' ? 1 : Math.min(.75, .3 + Math.max(p.from - p.at, p.at - p.to, 0) / 60); };

/** Every result of the sample report as a line behind the opening, the urgent one in the upper middle, the others taking turns. */
export const heroLines = (p = report()) => {
  const of = (...tiers: (string | null)[]) => p.all.filter(r => tiers.includes(r.tier)), late = of('improve'), fine = of('ok', null), out: Reading[] = [];
  while (late.length || fine.length) { const a = late.shift(), b = fine.shift(); if (a) out.push(a); if (b) out.push(b); }
  out.splice(5, 0, ...of('urgent'));
  return out.map(r => ({ id: r.test, tier: r.tier, off: outside(r, p.who) }));
};

/** A lab report as it is printed, that explains itself line by line. */
function Paper({ who, rows, hot, onPoint }: ReturnType<typeof report> & { hot: string; onPoint: (id: string) => void }) {
  const { t, x } = useT(), [open, setOpen] = useState('k');
  return <div className="paper">
    <header><b>{who.name}, {ageYears(who.dob)}</b><small>{t('paperHint')}</small></header>
    <div className="cols" aria-hidden="true"><span>{t('colTest')}</span><span>{t('colResult')}</span><span>{t('healthy')}</span></div>
    <ul>{rows.map(r => { const test = TEST[r.test], on = open === r.test;
      return <li key={r.test} className={`${r.tier} ${on ? 'on' : ''} ${hot === r.test ? 'hot' : ''}`} onPointerEnter={() => onPoint(r.test)}><button aria-expanded={on} onFocus={() => onPoint(r.test)} onClick={() => { onPoint(r.test); setOpen(on ? '' : r.test); }}><span>{x(test.name)}</span><b>{fmt(r.value)} <small>{test.unit}</small></b><span>{rangeText(healthyRange(r, who, r.date))}</span></button>
        {on && <p><b>{r.tier && x(TIER[r.tier])}.</b> {x(test.what)} {r.tier === 'ok' ? t('fine') : x((r.dir === 'lo' ? test.lo : test.hi) ?? UI.callNow)}</p>}</li>; })}</ul>
  </div>;
}

/** The browser's own install window where there is one, and the steps for each device where there is not. */
function Download() {
  const { t } = useT(), [steps, setSteps] = useState(false);
  if (DEMO_PAGE || isInstalled()) return null;
  return <><button aria-expanded={steps} onClick={async () => { if (!await install()) setSteps(v => !v); }}>{t('install')}</button>
    {steps && <dl className="get" aria-label={t('installTitle')}><div><dt>Android</dt><dd>{t('inAndroid')}</dd></div><div><dt>iPhone</dt><dd>{t('inPhone')}</dd></div><div><dt>{t('computer')}</dt><dd>{t('inComputer')}</dd></div></dl>}</>;
}

/** Counts up once, when it is first seen. */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null), [n, setN] = useState(() => matchMedia('(prefers-reduced-motion:reduce)').matches ? to : 0);
  useEffect(() => {
    if (n === to) return;
    let frame = 0; const seen = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; seen.disconnect(); const from = performance.now();
      const step = (now: number) => { const k = Math.min(1, Math.max(0, (now - from) / 1100)); setN(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) frame = requestAnimationFrame(step); }; frame = requestAnimationFrame(step); });
    seen.observe(ref.current!); return () => { seen.disconnect(); cancelAnimationFrame(frame); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref}>{n}</span>;
}

const PILLS = [['lock', 'factPrivate'], ['check', 'factOffline'], ['globe', 'factLang']] as const;
const NAV = [['w-how', 'navHow'], ['w-does', 'navDoes'], ['w-try', 'navTry'], ['w-family', 'navFamily']] as const;
const DOES = [['reports', 'doRead', 'doReadWhy'], ['urgent', 'doNext', 'doNextWhy'], ['meds', 'doMeds', 'doMedsWhy'], ['body', 'doBody', 'bodyShow'], ['plus', 'vaccines', 'moreVax'], ['sos', 'sos', 'moreSos']] as const;
const TRIES = [['read', 'reports', 'readTitle', 'readWhy'], ['number', 'gear', 'tryTitle', 'tryWhy'], ['meds', 'meds', 'medTitle', 'medShow']] as const;
const CARES = [['home', 'careFour'], ['lock', 'careSend'], ['reports', 'careDoctor'], ['check', 'careRemind'], ['globe', 'morePrivateWhy']] as const;

/** What a first-time visitor sees: a report as living lines, how it is read, things to try, then the way in. */
export function Welcome({ languages, onDemo, onOwn, busy, children }: { languages: ReactNode; onDemo: () => void; /** For someone with records here: the way to the unlock page. */ onOwn?: () => void; busy: boolean; children: ReactNode }) {
  const { t, x } = useT(), gate = useRef<HTMLElement>(null), [paper] = useState(report), [hot, setHot] = useState('k');
  const [lines] = useState(() => heroLines(paper));
  const [tab, setTab] = useState<(typeof TRIES)[number][0]>('read'), trial = TRIES.find(q => q[0] === tab)!;
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const now = paper.all.find(r => r.test === hot)!, start = onOwn ?? (() => gate.current?.scrollIntoView({ behavior: 'smooth' })), mine = t(onOwn ? 'openMine' : 'begin');
  const part = (title: Key, why: Key) => <div className="intro"><h2>{t(title)}</h2><p>{t(why)}</p></div>;
  return <main className="welcome">
    <header className="site"><div className="wide"><span className="brand"><Mark />Vitalis</span>
      <nav aria-label="Vitalis">{NAV.map(([id, k]) => <button key={id} className="plain" onClick={() => go(id)}>{t(k)}</button>)}</nav>
      <div className="right">{languages}<button className="mine" onClick={start}>{mine}</button></div></div></header>
    <div className="open">
      <Signal lines={lines} hot={hot} onPoint={setHot} />
      <section className="wide"><div className="pitch"><h1>{t('heroTitle')}</h1><p className="tag">{t('heroTag')}</p>
        <ul className="pills">{PILLS.map(([n, k]) => <li key={k}><Icon n={n} />{t(k)}</li>)}</ul>
        <div className="row"><button className="go" disabled={busy} onClick={onDemo}>{t('demo')}</button><Download /><button className="plain small-only" onClick={start}>{mine}</button></div>
        <p className="which"><span className="can">{t('lineHint')}</span><span className={`cur ${now.tier}`}><b>{x(TEST[now.test].name)}</b> {fmt(now.value)} {TEST[now.test].unit} <em>{now.tier && x(TIER[now.tier])}</em></span></p>
        <small>{t('demoPass')}</small></div></section>
    </div>
    <div className="wide"><dl className="facts">{([[0, 'fact0', 'fact0why'], [DRUGS.length, 'factMeds', 'factMedsWhy'], [Object.keys(ILLNESS).length, 'factIll', 'factIllWhy'], [TESTS.length, 'factTests', 'factTestsWhy']] as const).map(([n, a, b]) => <div key={a}><dt><Count to={n} /></dt><dd><b>{t(a)}</b>{t(b)}</dd></div>)}</dl></div>
    <Story />
    <section id="w-does" className="wide"><h2>{t('doesTitle')}</h2><p>{t('doesWhy')}</p>
      <ul className="does">{DOES.map(([n, a, b]) => <li key={a}><i className="chip"><Icon n={n} /></i><h3>{t(a)}</h3><p>{t(b)}</p></li>)}</ul></section>
    <section id="w-try" className="wide"><h2>{t('triesTitle')}</h2><p>{t('triesWhy')}</p>
      <div className="picks" role="group">{TRIES.map(([k, n, a]) => <button key={k} aria-pressed={k === tab} onClick={() => setTab(k)}><Icon n={n} />{t(a)}</button>)}</div>
      <div className="split trial" key={tab}>{part(trial[2], trial[3])}{tab === 'read' ? <Paper {...paper} hot={hot} onPoint={setHot} /> : tab === 'number' ? <TryNumber /> : <div className="ask"><TryMedicine /></div>}</div></section>
    <section id="w-family" className="wide"><div className="kin"><div><h2>{t('careTitle')}</h2><p>{t('careWhy')}</p><button className="meet" disabled={busy} onClick={onDemo}>{t('meet')}</button></div>
      <ul>{CARES.map(([n, k]) => <li key={k}><i className="chip"><Icon n={n} /></i>{t(k)}</li>)}</ul></div></section>
    <section className="enter" ref={gate}>{children}</section>
    <footer className="end"><div className="wide"><div><span className="brand"><Mark />Vitalis</span><p>{t('tagline')}</p></div>
      <nav aria-label={t('moreTitle')}>{NAV.map(([id, k]) => <button key={id} className="plain" onClick={() => go(id)}>{t(k)}</button>)}<button className="plain" onClick={() => { location.hash = 'privacy'; }}>{t('policy')}</button></nav><p className="fine">{t('disclaimer')}</p></div></footer>
  </main>;
}
