import { useRef, useState, type ReactNode } from 'react';
import { DEMO_PAGE, Dots, fmt, Mark, rangeText, useT } from '../ctx';
import { TIER, UI, type Key } from '../i18n';
import { healthyRange, judge, latest, place, TEST, worst, type Reading } from '../core/labs';
import { checkDrug, DRUG, isActive } from '../core/meds';
import { sampleData } from '../core/sample';
import { ageYears, today } from '../core/dates';
import { Alerts } from './Meds';
import { Figure } from './Body';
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

function SampleBody() {
  const [data] = useState(sampleData), list = latest(data.reports, data.profiles[0]);
  return <Figure tier={r => worst(list.filter(q => TEST[q.test].region === r).map(q => q.tier))} />;
}

/** Lines of the printed report, worst first, as a doctor would mark it. */
const LINES = ['k', 'hba1c', 'fbs', 'creat', 'egfr', 'hb', 'na', 'tsh'];

const report = () => { const data = sampleData(), who = data.profiles[0], list = latest(data.reports, who); return { who, rows: LINES.flatMap(id => list.filter(r => r.test === id)) }; };
/** How far outside its healthy range a result sits, 0 to 1, on the same scale the app draws. */
const outside = (r: Reading, who: ReturnType<typeof report>['who']) => { const p = place(r.value, healthyRange(r, who, r.date)); return !p || r.tier === 'ok' ? 0 : r.tier === 'urgent' ? 1 : Math.min(.75, .3 + Math.max(p.from - p.at, p.at - p.to, 0) / 60); };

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

const STEPS = [['s1', 's1why'], ['check', 's2why'], ['s3', 's3why']] as const;
const MORE = [['vaccines', 'moreVax'], ['sos', 'moreSos'], ['doctor', 'moreDoctor'], ['morePrivate', 'morePrivateWhy']] as const;
const NAV = [['w-try', 'navTry'], ['w-how', 'navHow'], ['w-body', 'body'], ['w-meds', 'meds']] as const;

/** What a first-time visitor sees: a report being read, then the way in. */
export function Welcome({ languages, onDemo, busy, children }: { languages: ReactNode; onDemo: () => void; busy: boolean; children: ReactNode }) {
  const { t, lang } = useT(), stop = lang === 'hi' ? '।' : '.', gate = useRef<HTMLElement>(null), [paper] = useState(report), [hot, setHot] = useState('k');
  const [lines] = useState(() => paper.rows.map(r => ({ id: r.test, tier: r.tier, off: outside(r, paper.who) })));
  const part = (title: Key, why: Key) => <div className="intro"><h2>{t(title)}</h2><p>{t(why)}</p></div>;
  return <main className="welcome">
    <div className="open">
      <Signal lines={lines} hot={hot} onPoint={setHot} />
      <header className="wide"><span className="brand"><Mark />Vitalis</span>
        <nav aria-label="Vitalis">{NAV.map(([id, k]) => <button key={id} className="plain" onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}>{t(k)}</button>)}</nav>{languages}</header>
      <section className="wide">
        <div className="pitch"><h1>{t('heroTitle')}</h1><p>{t('heroWhy')}</p>
          <div className="row"><button className="go" disabled={busy} onClick={onDemo}>{t('demo')}</button><Download /><button className="plain" onClick={() => gate.current?.scrollIntoView({ behavior: 'smooth' })}>{t('begin')}</button></div>
          <small>{t('demoPass')}</small><small>{t('factOffline')}{stop} {t('factLang')}{stop}</small></div>
        <Paper {...paper} hot={hot} onPoint={setHot} />
      </section>
    </div>
    <section id="w-try" className="wide split">{part('tryTitle', 'tryWhy')}<TryNumber /></section>
    <section id="w-how" className="wide"><h2>{t('stepsTitle')}</h2>
      <ol className="steps">{STEPS.map(([a, b]) => <li key={a}><h3>{t(a)}</h3><p>{t(b)}</p></li>)}</ol></section>
    <section id="w-body" className="wide split">{part('bodyTitle', 'bodyShow')}<SampleBody /></section>
    <section id="w-meds" className="wide split">{part('medTitle', 'medShow')}<div className="ask"><TryMedicine /></div></section>
    <section className="wide split"><h2>{t('moreTitle')}</h2>
      <ul className="more">{MORE.map(([a, b]) => <li key={a}><h3>{t(a)}</h3><p>{t(b)}</p></li>)}</ul></section>
    <section className="enter" ref={gate}>{children}</section>
    <p className="fine wide">{t('disclaimer')}</p>
  </main>;
}
