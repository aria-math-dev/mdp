import { Dots, Icon, ResultRow, useApp, useT } from '../ctx';
import { TIER, TIER_SUB, FOOD } from '../i18n';
import { latest, TEST, worst } from '../core/labs';
import { checkDrug, DRUG, isActive } from '../core/meds';
import { schedule } from '../core/vaccines';
import { ageYears, today } from '../core/dates';

export function Home() {
  const { data, person, go, update } = useApp(), { t, x, clock } = useT();
  const list = latest(data.reports, person), top = worst(list.map(r => r.tier)), day = today();
  const now = new Date().toTimeString().slice(0, 5);
  const doses = data.meds.filter(m => m.profileId === person.id && isActive(m)).flatMap(m => m.times.map(time => ({ m, time, key: `${m.id}|${day}|${time}` }))).sort((a, b) => a.time.localeCompare(b.time));
  const child = ageYears(person.dob) < 18, vax = child ? schedule(person, data.vax).filter(r => r.state === 'due' || r.state === 'overdue') : [];
  const mine = data.meds.filter(m => m.profileId === person.id);
  const warned = new Set(mine.filter(m => m.drug && checkDrug(DRUG[m.drug], person, mine.filter(o => o.id !== m.id), list).some(a => a.level === 'stop')).map(m => m.id));
  const toggle = (key: string) => update(d => { const taken = { ...d.taken }; if (taken[key]) delete taken[key]; else taken[key] = true; return { ...d, taken }; });

  return <>
    <section className="hero">
      <h1>{list.length ? t(top === 'urgent' ? 'seeDoctor' : top === 'improve' ? 'someWork' : top === 'ok' ? 'allGood' : 'noTier') : t('noReport')}</h1>
      {list.length ? <>
        {top === 'urgent' && <ul className="results">{list.filter(r => r.tier === 'urgent').map(r => <ResultRow key={r.test} r={r} />)}</ul>}
        <div className="tiers">{(top === 'urgent' ? ['improve', 'ok'] as const : ['urgent', 'improve', 'ok'] as const).map(k => {
          const rows = list.filter(r => r.tier === k);
          return <button key={k} className={k} onClick={() => go('reports')}><Dots tier={k} /><span className="what"><b>{x(TIER[k])}</b><small>{rows.length ? rows.slice(0, 3).map(r => x(TEST[r.test].name)).join(', ') + (rows.length > 3 ? ' …' : '') : x(TIER_SUB[k])}</small></span><span className="n">{rows.length}</span></button>;
        })}</div></> : <><p>{t('noReportWhy')}</p><button className="main" onClick={() => go('add-report')}><Icon n="plus" />{t('addReport')}</button></>}
    </section>
    <div className="side">
    <section>
      <h2>{t('dosesToday')}</h2>
      {doses.length ? <ul className="doses">{doses.map(({ m, time, key }) => {
        const done = !!data.taken[key], late = !done && time < now;
        return <li key={key} className={done ? 'done' : ''}><label><input type="checkbox" checked={done} onChange={() => toggle(key)} />
          <span className="time">{clock(time)}</span><span className="what"><b>{m.name} {m.dose}</b><small>{x(FOOD[m.food])}</small>{warned.has(m.id) && <small className="now">{t('stopCurrent')}</small>}</span>{done ? <em>{t('taken')}</em> : late ? <em className="late">{t('late')}</em> : null}</label></li>;
      })}</ul> : <p>{t('noDoses')} <button className="link" onClick={() => go('add-med')}>{t('addMed')}</button></p>}
    </section>
    {child && <section><h2>{t('vaccines')}</h2>
      <p>{vax.length ? <><b>{vax.length}</b> {t('vaxLeft')}: {vax.slice(0, 4).map(r => r.v.name).join(', ')}{vax.length > 4 && ' …'}</> : t('vaxWhy')}</p>
      <button onClick={() => go('vaccines')}>{t('seeAll')}</button></section>}
    </div>
  </>;
}
