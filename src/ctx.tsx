import { createContext, useContext, type ReactNode } from 'react';
import { UI, TIER, type Key } from './i18n';
import { parse } from './core/dates';
import { TEST, type Reading, type Tier } from './core/labs';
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

export const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void; big: boolean; setBig: (b: boolean) => void }>(null as never);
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
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5', ok: 'M5 13l5 5L20 7', improve: 'M12 19V5M6 11l6-6 6 6', urgent: 'M12 4v10M12 18.500v1', back: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3',
};
export const Icon = ({ n }: { n: keyof typeof ICONS }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[n]} /></svg>;

export const Badge = ({ tier }: { tier: Tier }) => <span className={`badge ${tier}`}><Icon n={tier} /></span>;

export function Shield() {
  return <svg className="shield" viewBox="0 0 200 230" role="img" aria-label="Vitalis">
    <path d="M100 6l88 34v78c0 54-40 88-88 106C52 206 12 172 12 118V40z" fill="#fffbdd" />
    <path d="M100 18l77 30v70c0 47-34 78-77 95-43-17-77-48-77-95V48z" fill="#93101a" />
    <path d="M100 18l77 30v70c0 47-34 78-77 95z" fill="#7d0b14" />
    <path d="M100 160C62 134 52 114 52 97c0-15 11-26 25-26 10 0 18 5 23 14 5-9 13-14 23-14 14 0 25 11 25 26 0 17-10 37-48 63z" fill="#e63946" />
    <path d="M24 110h48l10-24 16 48 12-34 7 10h59" fill="none" stroke="#fffbdd" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx="100" cy="184" r="15" fill="#fffbdd" /><path d="M93 183h14v10H93zM96 183v-4a4 4 0 018 0v4" fill="#4a0a0f" stroke="#4a0a0f" strokeWidth="2" fillRule="evenodd" />
  </svg>;
}

export const Head = ({ title, sub, back, children }: { title: string; sub?: string; back?: () => void; children?: ReactNode }) => {
  const { t } = useT();
  return <div className="head">{back && <button className="plain" onClick={back}><Icon n="back" />{t('back')}</button>}<h1>{title}</h1>{sub && <p>{sub}</p>}{children}</div>;
};

export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) =>
  <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;

export const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** One result in plain words. */
export function ResultRow({ r, onClick }: { r: Reading; onClick?: () => void }) {
  const { t, x } = useT(), test = TEST[r.test];
  const advice = r.tier === null ? t('noTier') : r.tier === 'ok' ? t('fine') : x((r.dir === 'lo' ? test.lo : test.hi) ?? UI.callNow);
  return <li className={`result ${r.tier ?? 'none'}`}>
    {r.tier ? <Badge tier={r.tier} /> : <span className="badge none">?</span>}
    <div>
      <div className="line"><b>{onClick ? <button className="link" onClick={onClick}>{x(test.name)}</button> : x(test.name)}</b>
        <span className="value">{fmt(r.value)} <small>{test.unit}</small></span></div>
      {r.tier === 'urgent' && <p className="now">{t('callNow')}</p>}
      <p>{x(test.what)} {advice}</p>
    </div>
  </li>;
}
export function TierGroups({ list, onClick }: { list: Reading[]; onClick?: (r: Reading) => void }) {
  const { x } = useT();
  return <>{(['urgent', 'improve', 'ok', null] as const).map(k => {
    const rows = list.filter(r => r.tier === k);
    return rows.length > 0 && <section key={k ?? 'none'} className="tier">
      {k && <h2>{x(TIER[k])}</h2>}
      <ul className="results">{rows.map(r => <ResultRow key={r.test + r.date} r={r} onClick={onClick && (() => onClick(r))} />)}</ul>
    </section>;
  })}</>;
}

export function save(name: string, text: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
