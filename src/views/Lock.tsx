import { LIMIT } from '../core/limits';
import { useEffect, useState, type FormEvent } from 'react';
import { Field, LangCtx, Mark, useT } from '../ctx';
import { claim, MIN_PASS, release, Vault } from '../core/vault';
import { sampleData } from '../core/sample';
import { heroLines, Welcome } from './Welcome';
import { Signal } from './Signal';
import { LANGS } from '../core/types';
import { useContext } from 'react';
import type { Key } from '../i18n';
import { keep } from '../core/remind';
import { setBackup } from '../core/backup';
import { today } from '../core/dates';
import { Privacy } from './Privacy';
import { NewPass } from './NewPass';
import { mayForget } from '../core/device';
import { grade } from '../core/strength';

export const Languages = () => {
  const { lang, setLang } = useContext(LangCtx);
  return <div className="choices" role="group">{LANGS.map(l => <button type="button" key={l.id} lang={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.name}</button>)}</div>;
};

const SAMPLE = 'sample family', MARK = 'vitalis-sample';
/** Whether the records on this device are the made-up family: known, or null when it has to be tried. */
const marked = () => { try { return localStorage.getItem(MARK); } catch { return null; } };
const mark = (v: string | null) => { try { if (v) localStorage.setItem(MARK, v); else localStorage.removeItem(MARK); } catch { /* private window */ } };

export function Lock({ door, setDoor, exists, keeps, onOpen, onChange }: { door: boolean; setDoor: (v: boolean) => void; exists: boolean; keeps: boolean; onOpen: (v: Vault) => Promise<void>; onChange: () => Promise<void> }) {
  const { t } = useT();
  const [pass, setPass] = useState(''), [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState<Key | null>(null);
  const [mode, setMode] = useState<'main' | 'restore' | 'erase'>('main');
  const [lines] = useState(() => heroLines()), [hot, setHot] = useState('k');
  const [file, setFile] = useState<File | null>(null), [bio, setBio] = useState(false);
  useEffect(() => { void Vault.hasBiometric().then(setBio); }, [exists]);
  // Someone who tried the demo sees the opening page again, not a locked door. The answer is remembered, so it is tried once.
  const [sample, setSample] = useState(() => exists ? marked() : '0');
  useEffect(() => {
    if (!exists) return setSample('0');
    const known = marked(); if (known) return setSample(known);
    void Vault.unlock(SAMPLE).then(() => '1', () => '0').then(v => { mark(v); setSample(v); });
  }, [exists]);

  // The privacy page has its own address, so the phone's back button leaves it.
  const [policy, setPolicy] = useState(location.hash === '#privacy');
  useEffect(() => { const f = () => { setPolicy(location.hash === '#privacy'); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);

  const attempt = async (f: () => Promise<Vault>, fail: Key, saved = true) => {
    setBusy(true); setError(null);
    if (saved && !await claim()) { setError('otherTab'); setBusy(false); return; }
    try {
      // Another tab may have made records since this page was drawn; a new start here would replace them.
      if (saved && !exists && await Vault.exists()) { release(); swap('main'); await onChange(); setBusy(false); return; }
      await onOpen(await f());
    } catch { release(); setError(fail); setBusy(false); }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'restore') { if (file && file.size > LIMIT.backup) return setError('tooBig'); if (file) void attempt(async () => { const v = await Vault.importBackup(await file.text(), pass); mark(pass === SAMPLE ? '1' : '0'); keep(null, false); setBackup({ saved: today() }); return v; }, 'restoreBad'); return; }
    if (exists) { void attempt(() => Vault.unlock(pass), 'wrong'); return; }
    if (pass.length < MIN_PASS) return setError('passShort');
    if (grade(pass) === 'weak') return setError('passWeak');
    if (pass !== again) return setError('passDiffer');
    void attempt(async () => { const v = await Vault.create(pass); mark('0'); return v; }, 'saveFail');
  };
  const swap = (m: typeof mode) => { setMode(m); setError(null); setPass(''); setAgain(''); };

  const demo = exists && sample === '1';
  const gate = <div className="gate">
      {exists && !demo && door && <Languages />}
      {!keeps && <p className="notice">{t('noStore')}</p>}
      {mode === 'erase' ? <><h2>{t('eraseYes')}</h2><p>{t('eraseSure')}</p>{error && <p className="error" role="alert">{t(error)}</p>}
        <div className="row"><button className="danger" onClick={async () => { if (!await claim()) return setError('otherTab'); await Vault.erase(); mark(null); keep(null, false); setBackup(null); try { localStorage.removeItem('vitalis-calendar'); } catch { /* private window */ } release(); swap('main'); await onChange(); }}>{t('eraseYes')}</button><button onClick={() => swap('main')}>{t('cancel')}</button></div></>
      : demo && mode === 'main' ? <><h2>{t('createTitle')}</h2><p>{t('sampleHere')}</p>{error && <p className="error" role="alert">{t(error)}</p>}<div className="row"><button onClick={() => swap('erase')}>{t('eraseYes')}</button></div></>
      : <form onSubmit={submit}>
        <h2>{t(mode === 'restore' ? 'restore' : exists ? 'unlockTitle' : 'createTitle')}</h2>
        {(mode === 'restore' || !exists) && <p>{t(mode === 'restore' ? 'restoreHint' : 'createWhy')}</p>}
        {mode === 'restore' && <input type="file" accept=".vitalis,application/json" aria-label={t('restore')} onChange={e => setFile(e.target.files?.[0] ?? null)} />}
        {mode === 'main' && exists && bio && <button type="button" className="main" disabled={busy} onClick={() => attempt(() => Vault.unlockBiometric(), 'bioFail')}>{t('unlockBio')}</button>}
        {mode === 'main' && !exists && mayForget() && <div className="notice ask"><b>{t('iosTitle')}</b><p>{t('iosWhy')}</p><p>{t('iosSteps')}</p></div>}
        {mode === 'main' && !exists ? <NewPass id="pass" label={t('passNew')} pass={pass} again={again} setPass={v => { setPass(v); setError(null); }} setAgain={setAgain} />
          : <Field label={t('pass')}><input id="pass" type="password" autoComplete="current-password" value={pass} onChange={e => setPass(e.target.value)} /></Field>}
        {error && <p className="error" role="alert">{t(error)}</p>}
        <button className="main" disabled={busy || !pass || (mode === 'restore' && !file)}>{t(mode === 'restore' ? 'restore' : exists ? 'unlock' : 'start')}</button>
        {mode === 'restore' ? <button type="button" className="plain" onClick={() => swap('main')}>{t('cancel')}</button>
          : exists ? <button type="button" className="plain" onClick={() => swap('erase')}>{t('forgot')}</button>
          : <button type="button" className="plain" onClick={() => swap('restore')}>{t('restore')}</button>}
      </form>}
    </div>;
  if (policy) return <main className="page policy"><Languages /><Privacy back={() => { location.hash = ''; }} /></main>;
  if (exists && sample == null) return null;
  const tryDemo = () => attempt(async () => { if (exists) return demo ? Vault.unlock(SAMPLE) : Vault.passing(sampleData()); const v = await Vault.create(SAMPLE, sampleData()); mark('1'); return v; }, exists ? 'wrong' : 'saveFail', !exists || demo);
  if (!exists || demo || !door) return <Welcome languages={<Languages />} busy={busy} onDemo={tryDemo} onOwn={exists && !demo ? () => { setDoor(true); scrollTo(0, 0); } : undefined}>{gate}</Welcome>;
  return <main className="lock open"><Signal lines={lines} hot={hot} onPoint={setHot} />
    <div className="wide"><div className="pitch"><span className="brand"><Mark />Vitalis</span><h1>{t('heroTitle')}</h1><p className="tag">{t('tagline')}</p><div className="row"><button className="plain" onClick={() => { setDoor(false); scrollTo(0, 0); }}>{t('seeSite')}</button><button className="plain" onClick={() => { location.hash = 'privacy'; }}>{t('policy')}</button></div></div>{gate}</div></main>;
}
