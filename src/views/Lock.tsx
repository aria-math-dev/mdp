import { useEffect, useState, type FormEvent } from 'react';
import { Field, LangCtx, Shield, useT } from '../ctx';
import { MIN_PASS, Vault } from '../core/vault';
import { sampleData } from '../core/sample';
import { LANGS } from '../core/types';
import { useContext } from 'react';
import type { Key } from '../i18n';

export const Languages = () => {
  const { lang, setLang } = useContext(LangCtx);
  return <div className="choices" role="group">{LANGS.map(l => <button type="button" key={l.id} lang={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.name}</button>)}</div>;
};

export function Lock({ exists, keeps, onOpen, onChange }: { exists: boolean; keeps: boolean; onOpen: (v: Vault) => Promise<void>; onChange: () => Promise<void> }) {
  const { t } = useT();
  const [pass, setPass] = useState(''), [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState<Key | null>(null);
  const [mode, setMode] = useState<'main' | 'restore' | 'erase'>('main');
  const [file, setFile] = useState<File | null>(null), [bio, setBio] = useState(false);
  useEffect(() => { void Vault.hasBiometric().then(setBio); }, [exists]);

  const attempt = async (f: () => Promise<Vault>, fail: Key) => {
    setBusy(true); setError(null);
    try { await onOpen(await f()); } catch { setError(fail); setBusy(false); }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'restore') { if (file) void attempt(async () => Vault.importBackup(await file.text(), pass), 'restoreBad'); return; }
    if (exists) { void attempt(() => Vault.unlock(pass), 'wrong'); return; }
    if (pass.length < MIN_PASS) return setError('passShort');
    if (pass !== again) return setError('passDiffer');
    void attempt(() => Vault.create(pass), 'saveFail');
  };
  const swap = (m: typeof mode) => { setMode(m); setError(null); setPass(''); setAgain(''); };

  return <main className="lock">
    <div className="cover"><Shield /><div className="word">Vitalis</div><p>{t('tagline')}</p></div>
    <div className="gate">
      <Languages />
      {!keeps && <p className="notice">{t('noStore')}</p>}
      {mode === 'erase' ? <><h1>{t('eraseYes')}</h1><p>{t('eraseSure')}</p>
        <div className="row"><button className="danger" onClick={async () => { await Vault.erase(); swap('main'); await onChange(); }}>{t('eraseYes')}</button><button onClick={() => swap('main')}>{t('cancel')}</button></div></>
      : <form onSubmit={submit}>
        <h1>{t(mode === 'restore' ? 'restore' : exists ? 'unlockTitle' : 'createTitle')}</h1>
        {(mode === 'restore' || !exists) && <p>{t(mode === 'restore' ? 'restoreHint' : 'createWhy')}</p>}
        {mode === 'restore' && <input type="file" accept=".vitalis,application/json" aria-label={t('restore')} onChange={e => setFile(e.target.files?.[0] ?? null)} />}
        {mode === 'main' && exists && bio && <button type="button" className="main" disabled={busy} onClick={() => attempt(() => Vault.unlockBiometric(), 'bioFail')}>{t('unlockBio')}</button>}
        <Field label={t('pass')}><input id="pass" type="password" autoComplete={exists ? 'current-password' : 'new-password'} value={pass} onChange={e => setPass(e.target.value)} /></Field>
        {mode === 'main' && !exists && <Field label={t('pass2')}><input id="pass2" type="password" autoComplete="new-password" value={again} onChange={e => setAgain(e.target.value)} /></Field>}
        {error && <p className="error" role="alert">{t(error)}</p>}
        <button className="main" disabled={busy || !pass || (mode === 'restore' && !file)}>{t(mode === 'restore' ? 'restore' : exists ? 'unlock' : 'start')}</button>
        {mode === 'main' && !exists && <button type="button" disabled={busy} onClick={() => attempt(() => Vault.create('sample family', sampleData()), 'saveFail')}>{t('demo')}</button>}
        {mode === 'main' && !exists && <small>{t('demoPass')}</small>}
        {mode === 'restore' ? <button type="button" className="plain" onClick={() => swap('main')}>{t('cancel')}</button>
          : exists ? <button type="button" className="plain" onClick={() => swap('erase')}>{t('forgot')}</button>
          : <button type="button" className="plain" onClick={() => swap('restore')}>{t('restore')}</button>}
      </form>}
    </div>
  </main>;
}
