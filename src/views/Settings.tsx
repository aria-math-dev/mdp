import { useContext, useEffect, useState, type FormEvent } from 'react';
import { DEMO_PAGE, Field, Head, Icon, LangCtx, TierGroups, useApp, useT } from '../ctx';
import { ALLERGY, CONDITION } from '../i18n';
import { Vault } from '../core/vault';
import { latest } from '../core/labs';
import { isActive } from '../core/meds';
import { ageYears } from '../core/dates';
import { Languages } from './Lock';
import { ReceivePerson, SendPerson } from './Share';
import { Remind } from './Remind';
import { isSample, useBackup } from './Backup';
import { NewPass } from './NewPass';
import { grade } from '../core/strength';
import type { Key } from '../i18n';

export function Settings({ onDoctor, simple, onSimple }: { onDoctor: (minutes: number) => void; simple: boolean; onSimple: (v: boolean) => void }) {
  const { person, go, lock, vault } = useApp(), { t, day } = useT(), copy = useBackup(), { big, setBig, light, setLight } = useContext(LangCtx);
  const [can, setCan] = useState(false), [bio, setBio] = useState(false), [fail, setFail] = useState(false);
  useEffect(() => { if (!DEMO_PAGE) { void Vault.biometricAvailable().then(setCan); void Vault.hasBiometric().then(setBio); } }, []);
  const turn = async () => {
    setFail(false);
    if (bio) { await Vault.disableBiometric(); setBio(false); return; }
    const ok = await vault.enableBiometric().catch(() => false); setBio(ok); setFail(!ok);
  };
  return <><Head title={t('settings')} back={() => go('home')} />
    <section className="block"><h2>{t('language')}</h2><Languages /><label className="tick"><input type="checkbox" checked={big} onChange={e => setBig(e.target.checked)} />{t('big')}</label><label className="tick"><input type="checkbox" checked={light} onChange={e => setLight(e.target.checked)} />{t('light')}</label><label className="tick"><input type="checkbox" checked={simple} onChange={e => onSimple(e.target.checked)} />{t('simple')}</label><p className="muted">{t('simpleWhy')}</p></section>
    <section className="block"><h2>{person.name}</h2><button onClick={() => go('edit-person')}>{t('edit')}</button></section>
    <section className="block"><h2>{t('doctor')}</h2><p>{t('doctorWhy')}</p><div className="row">{[5, 15, 30].map(m => <button key={m} onClick={() => onDoctor(m)}>{m} {t('minutes')}</button>)}</div></section>
    {!DEMO_PAGE && <><SendPerson key={person.id} /><ReceivePerson /></>}
    {!DEMO_PAGE && !vault.temporary && <section className="block"><h2>{t('backup')}</h2><p>{t('backupWhy')}</p><p><b>{copy.state.saved ? `${t('lastBackup')}: ${day(copy.state.saved)}` : t('neverBackup')}</b></p><button onClick={copy.make}>{t('backup')}</button></section>}
    {!DEMO_PAGE && !vault.temporary && !isSample() && <ChangePass onDone={copy.stale} />}
    {!DEMO_PAGE && !vault.temporary && <section className="block"><h2>{t('bioOn')}</h2>{can ? <button onClick={turn}>{t(bio ? 'off' : 'on')}</button> : <p>{t('bioNo')}</p>}{fail && <p className="error" role="alert">{t('bioNo')}</p>}</section>}
    <section className="block"><h2>{t('plans')}: {t('planFamily')}</h2><p>{t('plansWhy')}</p><button onClick={() => go('plans')}>{t('planSee')}</button></section>
    <section className="block"><h2>{t('dueTitle')}</h2><Remind /></section>
    <section className="block"><h2><Icon n="lock" /> {t('tagline')}</h2><p>{t('privacy')}</p><button className="plain" onClick={() => go('privacy')}>{t('policy')}</button>{DEMO_PAGE && <p>{t('previewNote')}</p>}<button className="main" onClick={lock}>{t('lock')}</button></section></>;
}

/** Someone who once chose an easy passphrase can replace it without losing anything. */
function ChangePass({ onDone }: { onDone: () => void }) {
  const { t } = useT(), [now, setNow] = useState(''), [pass, setPass] = useState(''), [again, setAgain] = useState('');
  const [note, setNote] = useState<Key | null>(null), [busy, setBusy] = useState(false);
  const go = async (e: FormEvent) => {
    e.preventDefault();
    if (grade(pass) === 'weak') return setNote('passWeak');
    if (pass !== again) return setNote('passDiffer');
    setBusy(true); setNote(null);
    try { await Vault.changePass(now, pass); setNow(''); setPass(''); setAgain(''); onDone(); setNote('passChanged'); } catch { setNote('wrong'); }
    setBusy(false);
  };
  return <section className="block"><details><summary>{t('passChange')}</summary><form onSubmit={go}><Field label={t('passNow')}><input id="now" type="password" autoComplete="current-password" value={now} onChange={e => setNow(e.target.value)} /></Field>
    <NewPass id="next" label={t('passNew')} pass={pass} again={again} setPass={v => { setPass(v); setNote(null); }} setAgain={setAgain} /><button className="main" disabled={busy || !now || !pass}>{t('save')}</button></form></details>
    {note && <p className={note === 'passChanged' ? '' : 'error'} role="alert">{t(note)}</p>}</section>;
}

/** Read-only, one person, and the key is dropped when the time is up. */
export function DoctorView({ until }: { until: number }) {
  const { data, person, lock } = useApp(), { t, x, clock } = useT();
  const [left, setLeft] = useState(until - Date.now());
  useEffect(() => {
    const tick = () => { const l = until - Date.now(); setLeft(l); if (l <= 0) lock(); };
    const id = setInterval(tick, 1000); document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [until, lock]);
  const s = Math.max(0, Math.ceil(left / 1000));
  if (!s) return null;
  const note = (xs: string[]) => xs.filter(Boolean).join(', ') || '–';
  return <><header className="top doctor"><span className="brand">{t('doctorView')}</span><span role="timer">{t('locksIn')} {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span><button className="cream" onClick={lock}>{t('endNow')}</button></header>
    <main className="page"><Head title={person.name} sub={`${ageYears(person.dob)} ${t('years')} · ${t(person.sex === 'F' ? 'female' : 'male')} · ${person.blood || t('unknown')}`} />
      <dl className="info"><div><dt>{t('allergies')}</dt><dd>{note([...person.allergies.map(a => x(ALLERGY[a])), person.allergyNote])}</dd></div><div><dt>{t('conditions')}</dt><dd>{note([...person.conditions.map(c => x(CONDITION[c])), person.conditionNote])}</dd></div>
        <div><dt>{t('medicines')}</dt><dd>{note(data.meds.filter(m => m.profileId === person.id && isActive(m)).map(m => `${m.name} ${m.dose} (${m.times.map(clock).join(', ')})`))}</dd></div></dl>
      <TierGroups list={latest(data.reports, person)} /></main></>;
}
