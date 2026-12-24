import { createContext, useContext, type ReactNode } from 'react';
import { UI, TIER, type Key } from './i18n';
import { parse } from './core/dates';
import { healthyRange, place, TEST, type Range, type Reading, type Tier } from './core/labs';
import { tr, type Data, type L, type Lang, type Profile } from './core/types';
import type { Vault } from './core/vault';

/** The hosted demo page runs in a frame that blocks printing, downloads and sensors. */
export const DEMO_PAGE = import.meta.env.MODE === 'page';

export interface App {
  data: Data; person: Profile; vault: Vault;
  update: (f: (d: Data) => Data) => void;
  go: (screen: string) => void; pick: (id: string) => void; lock: () => void;
}
export const AppCtx = createContext<App>(null as never);
export const useApp = () => useContext(AppCtx);

export const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void; big: boolean; setBig: (b: boolean) => void; light: boolean; setLight: (b: boolean) => void }>(null as never);
export function useT() {
  const { lang } = useContext(LangCtx);
  return {
    lang, t: (k: Key) => tr(UI[k], lang), x: (l: L) => tr(l, lang),
    day: (s: string) => parse(s).toLocaleDateString(`${lang}-IN`, { day: 'numeric', month: 'short', year: 'numeric' }),
    clock: (s: string) => { const [h, m] = s.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString(`${lang}-IN`, { hour: 'numeric', minute: '2-digit' }); },
  };
}

const ICONS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', reports: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', body: 'M12 7a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM6 9h12M12 9v6M12 15l-3 7M12 15l3 7',
  meds: 'M8 3.500a4.500 4.500 0 00-3 8l7.500 7.500a4.500 4.500 0 006.500-6.500L11.500 5A4.500 4.500 0 008 3.500zM8.500 15.500l7-7', sos: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v7M8.500 11.500h7',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5', urgent: 'M12 4v10M12 18.500v1', back: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', camera: 'M4 7.500h4L9.500 5h5L16 7.500h4V19H4zM12 9.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7z', check: 'M5 12.500l4.500 4.500L19 7.500', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3',
};
export const Icon = ({ n }: { n: keyof typeof ICONS }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[n]} /></svg>;

/** Three dots, one per group. The filled one is this result, so position says it as well as colour. */
export const Dots = ({ tier }: { tier: Tier | null }) => <span className={`dots ${tier ?? 'none'}`} aria-hidden="true"><i /><i /><i /></span>;

/** The logo: the three dots joined into a V. */
export const Mark = () => <svg className="mark" viewBox="0 0 120 100" aria-hidden="true">
  <path d="M20 20L60 80L100 20" fill="none" stroke="#fffbdd" strokeWidth="9" />
  <g stroke="#fffbdd" strokeWidth="5"><circle cx="20" cy="20" r="14" fill="#4cc07f" /><circle cx="60" cy="80" r="14" fill="#ffab4a" /><circle cx="100" cy="20" r="14" fill="#ff7a78" /></g>
</svg>;

/** One heartbeat through the three dots of the logo. */
export const Beat = () => <svg className="beat" viewBox="0 0 1200 200" aria-hidden="true">
        <path pathLength="1" d="M0 120H210l22-26 22 26h40l16 24 34-116 34 150 20-58h210l22-26 22 26h40l16 24 34-104 34 138 20-58h170l22-26 22 26h40l16 24 34-116 34 150 20-58h200" />
        <circle className="ok" cx="344" cy="28" r="9" /><circle className="improve" cx="742" cy="40" r="9" /><circle className="urgent" cx="1100" cy="28" r="9" />
      </svg>;

/** The opening of a section on the main page: what it is, and what you can do there. */
export const Lead = ({ icon, title, sub, children }: { icon: keyof typeof ICONS; title: string; sub?: string; children?: ReactNode }) =>
  <div className="lead"><span className="tile"><Icon n={icon} /></span><h2>{title}</h2>{sub && <p>{sub}</p>}{children && <div className="row">{children}</div>}</div>;

export const Head = ({ title, sub, back, children }: { title: string; sub?: string; back?: () => void; children?: ReactNode }) => {
  const { t } = useT();
  return <div className="head">{back && <button className="plain" onClick={back}><Icon n="back" />{t('back')}</button>}<h1>{title}</h1>{sub && <p>{sub}</p>}{children}</div>;
};

export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) =>
  <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;

export const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

export const rangeText = ([lo, hi]: Range) => lo != null && hi != null ? `${fmt(lo)}–${fmt(hi)}` : hi != null ? `≤ ${fmt(hi)}` : lo != null ? `≥ ${fmt(lo)}` : null;

/** The healthy part of the scale, and a pin where this result sits. */
function RangeBar({ r }: { r: Reading }) {
  const { t } = useT(), { person } = useApp();
  const range = healthyRange(r, person, r.date), p = place(r.value, range);
  if (!p) return null;
  return <div className="range"><div className="scale" aria-hidden="true"><i className="zone" style={{ left: `${p.from}%`, width: `${p.to - p.from}%` }} /><i className="pin" style={{ left: `${p.at}%` }} /></div>
    <small>{t('healthy')} {rangeText(range)} {TEST[r.test].unit}</small></div>;
}

/** One result in plain words. Healthy ones stay on one line until opened. */
export function ResultRow({ r }: { r: Reading }) {
  const { t, x } = useT(), test = TEST[r.test];
  const value = <span className="value">{fmt(r.value)} <small>{test.unit}</small></span>;
  const ok = r.tier === 'ok';
  const advice = ok ? t('fine') : r.tier === null ? t('noTier') : x((r.dir === 'lo' ? test.lo : test.hi) ?? UI.callNow);
  // The name, the number and the bar are the button; urgent results start open.
  return <li className={`result ${r.tier ?? 'none'}`}><details open={r.tier === 'urgent' || r.tier === null}>
    <summary><b>{x(test.name)}</b>{value}{!ok && <RangeBar r={r} />}</summary>
    {ok && <RangeBar r={r} />}<p>{x(test.what)} {advice}</p>
  </details></li>;
}
export function TierGroups({ list }: { list: Reading[] }) {
  const { t, x } = useT();
  return <>{(['urgent', 'improve', 'ok', null] as const).map(k => {
    const rows = list.filter(r => r.tier === k);
    return rows.length > 0 && <section key={k ?? 'none'} className="tier">
      {k && <h2><Dots tier={k} />{x(TIER[k])}</h2>}
      {k === 'urgent' && <p className="now">{t('callNow')}</p>}
      <ul className="results">{rows.map(r => <ResultRow key={r.test + r.date} r={r} />)}</ul>
    </section>;
  })}</>;
}

export function save(name: string, text: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
