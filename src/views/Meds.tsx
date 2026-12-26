import { useMemo, useState } from 'react';
import { Field, Head, Icon, useApp, useT } from '../ctx';
import { CONDITION, FOOD } from '../i18n';
import { checkDrug, DRUG, DRUGS, findDrug, isActive, isCurrent, MISSED, noteLeft, type Alert, type Drug, type Level } from '../core/meds';
import { latest } from '../core/labs';
import { ageRows, ILLNESS, WORKS, type Illness } from '../core/works';
import { STUDIES } from '../core/studies';
import { label } from '../core/labels';
import { REVIEWED } from '../core/reviewed';
import { SeeIt } from './Scene';
import { maybeTwo } from '../core/brands';
import { Remind } from './Remind';
import { ageYears, isDate, today } from '../core/dates';
import { uid, type Condition, type Food, type Med } from '../core/types';

/** Several illnesses with the same warning are one sentence, not one each. */
const joined = (list: Alert[]) => { const m = new Map<string, Alert[]>(); list.forEach((a, i) => { const k = a.condition ? a.why[0] : String(i); m.set(k, [...m.get(k) ?? [], a]); }); return [...m.values()]; };
/** `current`: already being taken, so the danger of stopping suddenly counts too. */
export function Alerts({ list, known = true, current = false }: { list: Alert[]; known?: boolean; current?: boolean }) {
  const { t, x } = useT();
  if (!known) return <div className="alert care"><b>{t('care')}</b><p>{t('unknownMed')}</p></div>;
  if (!list.length) return <div className="alert ok"><b>{t('clear')}</b><p>{t('clearWhy')}</p></div>;
  return <>{(['stop', 'care'] as const).map(l => { const rows = list.filter(a => a.level === l); return rows.length > 0 && <div key={l} className={`alert ${l}`}><b><Icon n="urgent" />{t(l === 'stop' && current ? 'stopCurrent' : l)}</b>
    <ul>{joined(rows).map(([a, ...more], i) => <li key={i}>{a.withMed && <strong>{t('withMed')} {a.withMed}: </strong>}{x(a.why)}{a.condition && ` ${[a, ...more].map(q => x(CONDITION[q.condition!])).join(', ')}.`}</li>)}</ul></div>; })}</>;
}
/** A brand with letters added can hold a second medicine, which was not checked. */
const Two = ({ name, d }: { name: string; d: Drug }) => { const { t, x } = useT();
  return maybeTwo(name, d.names) ? <div className="alert care two-in-one"><b><Icon n="urgent" />{t('twoTitle')}</b><p>{t('twoWhy')} {x(d.name)}. {t('twoDo')}</p></div> : null; };
/** What was typed as an allergy and could not be checked is said, not passed over. */
const NoteLeft = () => { const { person } = useApp(), { t } = useT(), left = noteLeft(person.allergyNote); return left ? <p className="warn">{t('noteLeft')}: {left}</p> : null; };
export function DrugInfo({ d }: { d: Drug }) {
  const { person } = useApp(), { t, x, day } = useT(), seen = REVIEWED[d.id], w = WORKS[d.id], age = ageYears(person.dob), worse = Object.entries(d.avoid ?? {}) as [Condition, Level][];
  return <><p className={`checked ${seen ? 'yes' : ''}`}>{seen ? `${t(seen.by === 'doctor' ? 'byDoctor' : 'byPharmacist')}, ${day(seen.on)}` : t('notReviewed')}</p><SeeIt w={w} /><section className="ages"><h2>{t('byAge')}</h2><ul>{ageRows(d).map(r => { const you = age >= r.from && (r.to == null || age < r.to);
      return <li key={r.from} className={r.level ?? ''} aria-current={you || undefined}><b>{r.to == null ? `${r.from}+` : r.to - r.from === 1 ? r.from : `${r.from}–${r.to - 1}`} <small>{t('years')}</small></b>
        <span>{r.level && <strong>{t(r.level === 'stop' ? 'ageStop' : 'ageAsk')}</strong>}{x(r.why)}{you && <em>{person.name}, {age}</em>}</span></li>; })}</ul></section>
    <div className="about"><dl className="info"><div><dt>{t('forWhat')}</dt><dd>{x(d.use)}</dd></div><div><dt>{t('howWorks')}</dt><dd>{x(w.how)}</dd></div>{worse.length > 0 && <div><dt>{t('makesWorse')}</dt><dd>{worse.map(([c]) => x(CONDITION[c])).join(', ')}</dd></div>}{([['food', FOOD[d.food]], ['effects', d.effects], ['ifMissed', MISSED[d.missed]], ['ifSkipped', d.skip], ['afterIt', d.after]] as const).map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{x(v)}</dd></div>)}</dl>
    <div>    {STUDIES[d.id] && <section className="studies"><h2>{t('studies')}</h2><p className="muted">{t('studiesWhy')}</p><ul>{STUDIES[d.id].map((s, i) => <li key={i} className={s.found}><b>{t(s.found)}</b><p>{x(s.say)}</p>
      <a href={s.url} target="_blank" rel="noreferrer">{s.where}{s.mit && ` · ${t('mit')}`}</a></li>)}</ul></section>}
    {label(d.id) && <section className="studies"><h2>{t('official')}</h2><p className="muted">{t('officialWhy')}</p><a href={label(d.id)} target="_blank" rel="noreferrer">{t('openLabel')}</a></section>}</div></div></>;
}

export function Meds() {
  const { data, person, go, update } = useApp(), { t, x, day, clock } = useT();
  const [sure, setSure] = useState<string | null>(null);
  const mine = data.meds.filter(m => m.profileId === person.id), labs = latest(data.reports, person);
  const now = mine.filter(m => isCurrent(m)), past = mine.filter(m => !isCurrent(m));
  const item = (m: Med) => { const d = m.drug ? DRUG[m.drug] : undefined, alerts = d ? checkDrug(d, person, mine.filter(o => o.id !== m.id), labs) : [];
    const del = sure === m.id ? <div className="row"><span>{t('sureDelete')}</span><button className="danger" onClick={() => update(q => ({ ...q, meds: q.meds.filter(o => o.id !== m.id) }))}>{t('remove')}</button><button onClick={() => setSure(null)}>{t('cancel')}</button></div>
        : <button className="plain" onClick={() => setSure(m.id)}>{t('remove')}</button>;
    return <li key={m.id} className="med"><div className="line"><h3>{m.name} <small>{m.dose}</small></h3><span>{m.times.map(clock).join(', ')}</span></div>
      <p className="muted">{x(FOOD[m.food])} · {m.end ? `${day(m.end)} ${t('until')}` : t('ongoing')}</p>
      {d && <Two name={m.name} d={d} />}
      {(alerts.length > 0 || !d) && <Alerts list={alerts} known={!!d} current />}
      {d ? <details><summary>{t('about')}</summary><DrugInfo d={d} />{del}</details> : del}</li>; };
  return <><Head title={t('meds')}><button className="main" onClick={() => go('add-med')}><Icon n="plus" />{t('addMed')}</button><button className="plain" onClick={() => go('lookup')}>{t('lookup')}</button></Head>
    {now.length ? <ul className="meds">{now.map(item)}</ul> : <p className="empty">{t('noMeds')}</p>}
    {now.some(m => m.times.length) && <Remind />}
    {past.length > 0 && <details><summary>{t('finished')} ({past.length})</summary><ul className="meds">{past.map(item)}</ul></details>}</>;
}

export function AddMed() {
  const { data, person, go, update } = useApp(), { t, x } = useT();
  const [name, setName] = useState(''), [dose, setDose] = useState(''), [times, setTimes] = useState(['08:00']), [food, setFood] = useState<Food | null>(null);
  const [start, setStart] = useState(today()), [end, setEnd] = useState(''), [aware, setAware] = useState(false);
  const d = findDrug(name), typed = name.trim().length > 2;
  const alerts = d ? checkDrug(d, person, data.meds.filter(m => m.profileId === person.id), latest(data.reports, person)) : [];
  const stop = alerts.some(a => a.level === 'stop');
  const ok = typed && times.every(Boolean) && isDate(start) && (!end || (isDate(end) && end >= start)) && (!stop || aware);
  const add = () => { update(q => ({ ...q, meds: [...q.meds, { id: uid(), profileId: person.id, drug: d?.id, name: name.trim(), dose: dose.trim(), times: [...new Set(times)].sort(), food: food ?? d?.food ?? 'any', start, end: end || undefined, doctorAware: stop || undefined }] })); go('meds'); };
  return <><Head title={t('addMed')} sub={person.name} back={() => go('meds')} />
    <Field label={t('medName')}><input id="med-name" list="drugs" autoComplete="off" value={name} onChange={e => { setName(e.target.value); setAware(false); }} /></Field>
    <datalist id="drugs">{DRUGS.flatMap(q => q.names).map(q => <option key={q} value={q[0].toUpperCase() + q.slice(1)} />)}</datalist>
    {typed && d && <Two name={name} d={d} />}
    {/* Half a medicine checked is not "no problem found". */}
    {typed && (alerts.length > 0 || !d || !maybeTwo(name, d.names)) && <Alerts list={alerts} known={!!d} />}
    {typed && d && <NoteLeft />}
    {stop && <label className="tick"><input type="checkbox" checked={aware} onChange={e => setAware(e.target.checked)} />{t('doctorKnows')}</label>}
    <div className="grid2"><Field label={t('dose')}><input id="med-dose" value={dose} onChange={e => setDose(e.target.value)} /></Field>
      <Field label={t('food')}><select value={food ?? d?.food ?? 'any'} onChange={e => setFood(e.target.value as Food)}>{(Object.keys(FOOD) as Food[]).map(f => <option key={f} value={f}>{x(FOOD[f])}</option>)}</select></Field></div>
    <fieldset><legend>{t('times')}</legend><div className="row times">{times.map((v, i) => <span key={i}><input type="time" aria-label={`${t('times')} ${i + 1}`} value={v} onChange={e => setTimes(ts => ts.map((q, j) => j === i ? e.target.value : q))} />{times.length > 1 && <button className="plain" aria-label={`${t('remove')} ${v}`} onClick={() => setTimes(ts => ts.filter((_, j) => j !== i))}>×</button>}</span>)}
      {times.length < 6 && <button onClick={() => setTimes(ts => [...ts, ['20:00', '14:00', '22:00', '11:00', '17:00'][ts.length - 1]])}><Icon n="plus" />{t('addTime')}</button>}</div></fieldset>
    <div className="grid2"><Field label={t('startDay')}><input type="date" value={start} onChange={e => setStart(e.target.value)} /></Field><Field label={t('endDay')}><input type="date" min={start} value={end} onChange={e => setEnd(e.target.value)} /></Field></div>
    <button className="main" disabled={!ok} onClick={add}>{t('save')}</button>
    {d && <DrugInfo d={d} />}</>;
}

/** The whole list as an index, A to Z in the language on screen, marked for the person it is open for. */
export function Lookup() {
  const { data, person, go } = useApp(), { t, x, lang } = useT();
  const [q, setQ] = useState(''), [open, setOpen] = useState<string | null>(null), [ill, setIll] = useState<Illness | null>(null);
  const labs = useMemo(() => latest(data.reports, person), [data.reports, person]);
  const check = (d: Drug) => checkDrug(d, person, data.meds.filter(m => m.profileId === person.id && m.drug !== d.id && isActive(m)), labs);
  const level = (list: Alert[]) => list.some(a => a.level === 'stop') ? 'stop' : list.length ? 'care' : null;
  const sorted = useMemo(() => [...DRUGS].sort((a, b) => x(a.name).localeCompare(x(b.name), lang)), [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = q.trim().toLowerCase(), hits = sorted.filter(d => (!ill || WORKS[d.id].for.includes(ill)) && (!s || d.names.some(n => n.includes(s)) || d.name.some(n => n.toLowerCase().includes(s))));
  const groups = new Map<string, Drug[]>(), done = hits.filter(d => REVIEWED[d.id]); if (done.length) groups.set(t('reviewedList'), done);
  for (const d of hits) if (!REVIEWED[d.id]) { const k = [...x(d.name)][0].toUpperCase(); groups.set(k, [...groups.get(k) ?? [], d]); }
  const d = open ? DRUG[open] : null;
  if (d) { const found = check(d);
    return <><Head title={x(d.name)} sub={d.names.slice(1).map(n => n[0].toUpperCase() + n.slice(1)).join(', ')} back={() => setOpen(null)} tone={level(found) ?? 'clear'} aside={<><h2>{t('checkedFor')} {person.name}</h2><Alerts list={found} /><NoteLeft /></>} /><DrugInfo d={d} /></>; }
  return <><Head title={t('lookup')} back={() => go('meds')} aside={<><Field label={t('medName')}><input id="lookup" type="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} /></Field>
      <Field label={t('illness')}><select id="illness" value={ill ?? ''} onChange={e => setIll((e.target.value || null) as Illness | null)}><option value="">{t('anyIllness')}</option>{(Object.keys(ILLNESS) as Illness[]).map(k => <option key={k} value={k}>{x(ILLNESS[k])}</option>)}</select></Field></>} />
    <div className="key"><p role="status"><b>{hits.length}</b> {t(hits.length === 1 ? 'medOne' : 'medCount')}</p><p>{t('checkedFor')} {person.name}:</p><p><i className="flag stop" />{t('stop')}</p><p><i className="flag care" />{t('care')}</p>{!done.length && <p className="none">{t('noneReviewed')}</p>}</div>
    {hits.length ? <div className="index">{[...groups].map(([k, ds]) => <section key={k}><h2>{k}</h2><ul className="list">{ds.map(h => { const l = level(check(h)); return <li key={h.id}><button onClick={() => { setOpen(h.id); scrollTo(0, 0); }}><b>{x(h.name)}</b>{l && <i className={`flag ${l}`} role="img" aria-label={t(l)} />}<small>{x(h.use)}</small></button></li>; })}</ul></section>)}</div> : <Alerts list={[]} known={false} />}</>;
}
