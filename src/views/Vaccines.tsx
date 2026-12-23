import { useState } from 'react';
import { Head, useApp, useT } from '../ctx';
import { GROUPS, schedule, type VaxRow } from '../core/vaccines';
import { today } from '../core/dates';

export function Vaccines() {
  const { data, person, go, update } = useApp(), { t, x, day } = useT();
  const [edit, setEdit] = useState<string | null>(null), [date, setDate] = useState(today());
  const rows = schedule(person, data.vax);
  const set = (id: string, d?: string) => { update(q => { const vax = { ...q.vax }, k = `${person.id}|${id}`; if (d) vax[k] = d; else delete vax[k]; return { ...q, vax }; }); setEdit(null); };
  const row = (r: VaxRow) => <li key={r.v.id} className={r.state}><div><b>{r.v.name}</b><small>{x(r.v.protects)}{r.v.note && ` · ${t(r.v.note)}`}</small>
    <em>{r.given ? `${t('given')} ${day(r.given)}` : r.state === 'overdue' ? t('overdue') : r.state === 'due' ? t('dueNow') : day(r.from)}</em></div>
    {r.given ? <button className="plain" onClick={() => set(r.v.id)}>{t('undo')}</button> : r.state !== 'later' && (edit === r.v.id
      ? <span className="row"><input type="date" aria-label={t('given')} min={person.dob} max={today()} value={date} onChange={e => setDate(e.target.value)} /><button className="main" disabled={!date || date > today() || date < person.dob} onClick={() => set(r.v.id, date)}>{t('save')}</button></span>
      : <button onClick={() => { setEdit(r.v.id); setDate(r.to < today() ? r.from : today()); }}>{t('markGiven')}</button>)}</li>;
  return <><Head title={t('vaccines')} sub={t('vaxWhy')} back={() => go('home')} />
    {GROUPS.map((g, i) => { const rs = rows.filter(r => r.v.group === i); return rs.length > 0 && <section key={i} className="vax"><h2>{x(g)} <small>{day(rs[0].from)}</small></h2><ul>{rs.map(row)}</ul></section>; })}</>;
}
