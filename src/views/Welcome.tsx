import { useRef, useState, type ReactNode } from 'react';
import { Dots, fmt, Icon, Mark, rangeText, useT } from '../ctx';
import { TIER, UI, type Key } from '../i18n';
import { healthyRange, judge, latest, TEST, worst } from '../core/labs';
import { checkDrug, DRUG, isActive } from '../core/meds';
import { sampleData } from '../core/sample';
import { today } from '../core/dates';
import { Alerts } from './Meds';
import { Figure } from './Body';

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

const STEPS = [['camera', 's1', 's1why'], ['check', 'check', 's2why'], [null, 's3', 's3why']] as const;
const MORE = [['shield', 'vaccines', 'moreVax'], ['sos', 'sos', 'moreSos'], ['clock', 'doctor', 'moreDoctor'], ['lock', 'morePrivate', 'morePrivateWhy']] as const;

/** What a first-time visitor sees: the app shown working, then the way in. */
export function Welcome({ languages, onDemo, busy, children }: { languages: ReactNode; onDemo: () => void; busy: boolean; children: ReactNode }) {
  const { t } = useT(), gate = useRef<HTMLElement>(null);
  const part = (title: Key, why: Key) => <div className="intro"><h2>{t(title)}</h2><p>{t(why)}</p></div>;
  return <main className="welcome">
    <header className="wide"><span className="brand"><Mark />Vitalis</span>{languages}</header>
    <section className="open wide">
      <div className="pitch"><h1>{t('heroTitle')}</h1><p>{t('heroWhy')}</p>
        <div className="row"><button className="go" disabled={busy} onClick={onDemo}>{t('demo')}</button><button onClick={() => gate.current?.scrollIntoView({ behavior: 'smooth' })}>{t('begin')}</button></div>
        <small>{t('demoPass')}</small></div>
      {/* One heartbeat through the three dots of the logo. */}
      <svg className="beat" viewBox="0 0 1200 200" aria-hidden="true">
        <path pathLength="1" d="M0 120H210l22-26 22 26h40l16 24 34-116 34 150 20-58h210l22-26 22 26h40l16 24 34-104 34 138 20-58h170l22-26 22 26h40l16 24 34-116 34 150 20-58h200" />
        <circle className="ok" cx="344" cy="28" r="9" /><circle className="improve" cx="742" cy="40" r="9" /><circle className="urgent" cx="1100" cy="28" r="9" />
      </svg>
    </section>
    <section className="wide split rise">{part('tryTitle', 'tryWhy')}<TryNumber /></section>
    <section className="wide rise"><h2>{t('stepsTitle')}</h2>
      <ol className="steps">{STEPS.map(([icon, a, b]) => <li key={a}><span className="tile">{icon ? <Icon n={icon} /> : <span className="dots all"><i /><i /><i /></span>}</span><h3>{t(a)}</h3><p>{t(b)}</p></li>)}</ol></section>
    <section className="wide pair">
      <div className="show rise"><h2>{t('bodyTitle')}</h2><p>{t('bodyShow')}</p><SampleBody /></div>
      <div className="show rise"><h2>{t('medTitle')}</h2><p>{t('medShow')}</p><TryMedicine /></div>
    </section>
    <section className="wide split rise"><h2>{t('moreTitle')}</h2>
      <ul className="more">{MORE.map(([icon, a, b]) => <li key={a}><span className="tile"><Icon n={icon} /></span><div><h3>{t(a)}</h3><p>{t(b)}</p></div></li>)}</ul></section>
    <section className="enter" ref={gate}>{children}</section>
    <p className="fine wide">{t('disclaimer')}</p>
  </main>;
}
