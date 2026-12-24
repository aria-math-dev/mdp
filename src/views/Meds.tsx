import { useState } from 'react';
import { DEMO_PAGE, Field, Head, Icon, save, useApp, useT } from '../ctx';
import { CONDITION, FOOD } from '../i18n';
import { checkDrug, DRUG, DRUGS, findDrug, isActive, isCurrent, MISSED, type Alert, type Drug } from '../core/meds';
import { latest } from '../core/labs';
import { ics } from '../core/calendar';
import { isDate, today } from '../core/dates';
import { uid, type Food, type Med } from '../core/types';

/** `current`: already being taken, so the danger of stopping suddenly counts too. */
export function Alerts({ list, known = true, current = false }: { list: Alert[]; known?: boolean; current?: boolean }) {
  const { t, x } = useT();
  if (!known) return <div className="alert care"><b>{t('care')}</b><p>{t('unknownMed')}</p></div>;
  if (!list.length) return <div className="alert ok"><b>{t('clear')}</b><p>{t('clearWhy')}</p></div>;
  return <>{(['stop', 'care'] as const).map(l => { const rows = list.filter(a => a.level === l); return rows.length > 0 && <div key={l} className={`alert ${l}`}><b><Icon n="urgent" />{t(l === 'stop' && current ? 'stopCurrent' : l)}</b>
    <ul>{rows.map((a, i) => <li key={i}>{a.withMed && <strong>{t('withMed')} {a.withMed}: </strong>}{x(a.why)}{a.condition && ` ${x(CONDITION[a.condition])}.`}</li>)}</ul></div>; })}</>;
}
export function DrugInfo({ d }: { d: Drug }) {
  const { t, x } = useT();
  return <dl className="info">{([['forWhat', d.use], ['food', FOOD[d.food]], ['effects', d.effects], ['ifMissed', MISSED[d.missed]], ['ifSkipped', d.skip], ['afterIt', d.after]] as const).map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{x(v)}</dd></div>)}</dl>;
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
      {(alerts.length > 0 || !d) && <Alerts list={alerts} known={!!d} current />}
      {d ? <details><summary>{t('about')}</summary><DrugInfo d={d} />{del}</details> : del}</li>; };
  return <><Head title={t('meds')}><button className="main" onClick={() => go('add-med')}><Icon n="plus" />{t('addMed')}</button><button className="plain" onClick={() => go('lookup')}>{t('lookup')}</button></Head>
    {now.length ? <ul className="meds">{now.map(item)}</ul> : <p className="empty">{t('noMeds')}</p>}
    {now.some(m => m.times.length) && !DEMO_PAGE && <div className="notice"><button onClick={() => save('vitalis-alarms.ics', ics(now, t('medTime')), 'text/calendar')}>{t('calendar')}</button><p>{t('calendarWhy')}</p></div>}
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
    {typed && <Alerts list={alerts} known={!!d} />}
    {stop && <label className="tick"><input type="checkbox" checked={aware} onChange={e => setAware(e.target.checked)} />{t('doctorKnows')}</label>}
    <div className="grid2"><Field label={t('dose')}><input id="med-dose" value={dose} onChange={e => setDose(e.target.value)} /></Field>
      <Field label={t('food')}><select value={food ?? d?.food ?? 'any'} onChange={e => setFood(e.target.value as Food)}>{(Object.keys(FOOD) as Food[]).map(f => <option key={f} value={f}>{x(FOOD[f])}</option>)}</select></Field></div>
    <fieldset><legend>{t('times')}</legend><div className="row times">{times.map((v, i) => <span key={i}><input type="time" aria-label={`${t('times')} ${i + 1}`} value={v} onChange={e => setTimes(ts => ts.map((q, j) => j === i ? e.target.value : q))} />{times.length > 1 && <button className="plain" aria-label={`${t('remove')} ${v}`} onClick={() => setTimes(ts => ts.filter((_, j) => j !== i))}>×</button>}</span>)}
      {times.length < 6 && <button onClick={() => setTimes(ts => [...ts, ['20:00', '14:00', '22:00', '11:00', '17:00'][ts.length - 1]])}><Icon n="plus" />{t('addTime')}</button>}</div></fieldset>
    <div className="grid2"><Field label={t('startDay')}><input type="date" value={start} onChange={e => setStart(e.target.value)} /></Field><Field label={t('endDay')}><input type="date" min={start} value={end} onChange={e => setEnd(e.target.value)} /></Field></div>
    <button className="main" disabled={!ok} onClick={add}>{t('save')}</button>
    {d && <DrugInfo d={d} />}</>;
}

export function Lookup() {
  const { data, person, go } = useApp(), { t, x } = useT();
  const [q, setQ] = useState(''), [open, setOpen] = useState<string | null>(null);
  const s = q.trim().toLowerCase(), hits = DRUGS.filter(d => !s || d.names.some(n => n.includes(s)) || d.name.some(n => n.toLowerCase().includes(s)));
  const d = open ? DRUG[open] : null;
  if (d) return <><Head title={x(d.name)} sub={d.names.slice(1).map(n => n[0].toUpperCase() + n.slice(1)).join(', ')} back={() => setOpen(null)} />
    <h2>{t('checkedFor')} {person.name}</h2><Alerts list={checkDrug(d, person, data.meds.filter(m => m.profileId === person.id && m.drug !== d.id && isActive(m)), latest(data.reports, person))} /><DrugInfo d={d} /></>;
  return <><Head title={t('lookup')} back={() => go('meds')} /><Field label={t('medName')}><input id="lookup" type="search" value={q} onChange={e => setQ(e.target.value)} /></Field>
    {hits.length ? <ul className="list">{hits.map(h => <li key={h.id}><button onClick={() => { setOpen(h.id); scrollTo(0, 0); }}><b>{x(h.name)}</b><small>{x(h.use)}</small></button></li>)}</ul> : <Alerts list={[]} known={false} />}</>;
}
