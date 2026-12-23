import { useState, type FormEvent } from 'react';
import { Field, Head, useApp, useT } from '../ctx';
import { ALLERGY, CONDITION } from '../i18n';
import { ageYears, isDate, today } from '../core/dates';
import { MAX_PROFILES, uid, type Allergy, type Condition, type Profile } from '../core/types';

export function Person({ edit, first }: { edit?: Profile; first?: boolean }) {
  const { update, go, pick, vault } = useApp(), { t, x } = useT();
  const [p, setP] = useState<Profile>(edit ?? { id: uid(), name: '', dob: '', sex: 'F', blood: '', allergies: [], allergyNote: '', conditions: [], conditionNote: '', contactName: '', contactPhone: '', abha: '' });
  const [error, setError] = useState<'need' | 'abhaBad' | null>(null), [sure, setSure] = useState(false);
  const set = (q: Partial<Profile>) => setP(o => ({ ...o, ...q }));
  const flip = <T,>(xs: T[], v: T) => xs.includes(v) ? xs.filter(o => o !== v) : [...xs, v];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const abha = p.abha.replace(/\D/g, '');
    if (!p.name.trim() || !isDate(p.dob) || p.dob > today() || ageYears(p.dob) > 120) return setError('need');
    if (abha && abha.length !== 14) return setError('abhaBad');
    const clean = { ...p, name: p.name.trim(), abha, conditions: p.sex === 'M' ? p.conditions.filter(c => c !== 'pregnant') : p.conditions };
    update(d => edit ? { ...d, profiles: d.profiles.map(o => o.id === p.id ? clean : o) } : d.profiles.length < MAX_PROFILES ? { ...d, profiles: [...d.profiles, clean] } : d);
    pick(p.id); go('home');
  };
  const remove = () => {
    update(d => {
      const gone = new Set(d.meds.filter(m => m.profileId === p.id).map(m => m.id));
      for (const r of d.reports) if (r.profileId === p.id && r.fileId) void vault.deleteFile(r.fileId);
      return { ...d, profiles: d.profiles.filter(o => o.id !== p.id), reports: d.reports.filter(r => r.profileId !== p.id), meds: d.meds.filter(m => m.profileId !== p.id),
        taken: Object.fromEntries(Object.entries(d.taken).filter(([k]) => !gone.has(k.split('|')[0]))), vax: Object.fromEntries(Object.entries(d.vax).filter(([k]) => !k.startsWith(`${p.id}|`))) };
    }); go('home');
  };
  const chips = <K extends string>(all: Record<K, readonly [string, string, string]>, on: K[], f: (k: K) => void) => <div className="chips">{(Object.keys(all) as K[]).map(k => <label key={k}><input type="checkbox" checked={on.includes(k)} onChange={() => f(k)} /><span>{x(all[k])}</span></label>)}</div>;

  return <form onSubmit={submit}><Head title={edit ? edit.name : first ? t('firstPerson') : t('addPerson')} back={first ? undefined : () => go('home')} />
    <Field label={t('name')}><input id="name" autoComplete="off" value={p.name} onChange={e => set({ name: e.target.value })} /></Field>
    <div className="grid3"><Field label={t('dob')}><input id="dob" type="date" max={today()} value={p.dob} onChange={e => set({ dob: e.target.value })} /></Field>
      <Field label={t('sex')} hint={t('sexWhy')}><select id="sex" value={p.sex} onChange={e => set({ sex: e.target.value as 'F' | 'M' })}><option value="F">{t('female')}</option><option value="M">{t('male')}</option></select></Field>
      <Field label={t('blood')}><select id="blood" value={p.blood} onChange={e => set({ blood: e.target.value })}><option value="">{t('unknown')}</option>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(b => <option key={b}>{b}</option>)}</select></Field></div>
    <fieldset><legend>{t('allergies')}</legend>{chips<Allergy>(ALLERGY, p.allergies, k => set({ allergies: flip(p.allergies, k) }))}<input aria-label={t('other')} placeholder={t('other')} maxLength={120} value={p.allergyNote} onChange={e => set({ allergyNote: e.target.value })} /></fieldset>
    <fieldset><legend>{t('conditions')}</legend>{chips<Condition>(CONDITION, p.conditions, k => set({ conditions: flip(p.conditions, k) }))}<input aria-label={t('other')} placeholder={t('other')} maxLength={120} value={p.conditionNote} onChange={e => set({ conditionNote: e.target.value })} /></fieldset>
    <div className="grid2"><Field label={t('contact')}><input id="cname" value={p.contactName} maxLength={60} onChange={e => set({ contactName: e.target.value })} /></Field><Field label={t('phone')}><input id="cphone" type="tel" value={p.contactPhone} maxLength={20} onChange={e => set({ contactPhone: e.target.value })} /></Field></div>
    <Field label={t('abha')}><input id="abha" inputMode="numeric" value={p.abha} onChange={e => set({ abha: e.target.value })} /></Field>
    {error && <p className="error" role="alert">{t(error)}</p>}
    <button className="main">{t('save')}</button>
    {edit && (sure ? <div className="row"><span>{t('sureDelete')}</span><button type="button" className="danger" onClick={remove}>{t('remove')}</button><button type="button" onClick={() => setSure(false)}>{t('cancel')}</button></div> : <button type="button" className="plain" onClick={() => setSure(true)}>{t('remove')}</button>)}</form>;
}
