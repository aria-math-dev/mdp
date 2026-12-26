import { Icon, Lead, ResultRow, useApp, useT } from '../ctx';
import { TIER, FOOD, type Key } from '../i18n';
import { BodyMap } from './Body';
import { EmergencyCard } from './Emergency';
import { BackupNudge } from './Backup';
import { latest, worst, type Tier } from '../core/labs';
import { checkDrug, DRUG, isActive } from '../core/meds';
import { schedule } from '../core/vaccines';
import { ageYears, today } from '../core/dates';

const TALLY = ['urgent', 'improve', 'ok'] as const;

export function Home({ onSimple }: { onSimple: () => void }) {
  const { data, person, go, update } = useApp(), { t, x, clock } = useT();
  const list = latest(data.reports, person), top = worst(list.map(r => r.tier)), day = today();
  const now = new Date().toTimeString().slice(0, 5);
  const doses = data.meds.filter(m => m.profileId === person.id && isActive(m)).flatMap(m => m.times.map(time => ({ m, time, key: `${m.id}|${day}|${time}` }))).sort((a, b) => a.time.localeCompare(b.time));
  const child = ageYears(person.dob) < 18, vax = child ? schedule(person, data.vax).filter(r => r.state === 'due' || r.state === 'overdue') : [];
  const mine = data.meds.filter(m => m.profileId === person.id);
  const warned = new Set(mine.filter(m => m.drug && checkDrug(DRUG[m.drug], person, mine.filter(o => o.id !== m.id), list).some(a => a.level === 'stop')).map(m => m.id));
  const left = doses.filter(d => !data.taken[d.key]), next = left.find(d => d.time >= now) ?? left[0]; // the one dose to notice
  const toggle = (key: string) => update(d => { const taken = { ...d.taken }; if (taken[key]) delete taken[key]; else taken[key] = true; return { ...d, taken }; });

  const link = (screen: string, label: Key) => <button onClick={() => go(screen)}>{t(label)}</button>;
  const rows = (k: Tier | null) => list.filter(r => r.tier === k);

  return <>
    <section className={`hero ${top ?? 'none'}`} id="at-home">
      <div className="state"><div><h1>{list.length ? t(top === 'urgent' ? 'seeDoctor' : top === 'improve' ? 'someWork' : top === 'ok' ? 'allGood' : 'noTier') : t('noReport')}</h1>
        {top === 'urgent' && <p className="now">{t('evenWell')}</p>}{!list.length && <><p>{t('noReportWhy')}</p><button className="main" onClick={() => go('add-report')}><Icon n="plus" />{t('addReport')}</button></>}</div>
        {top === 'urgent' && <ul className="results">{list.filter(r => r.tier === 'urgent').map(r => <ResultRow key={r.test} r={r} />)}</ul>}
      </div>
      {list.some(r => r.tier) && <div className="tally"><div aria-hidden="true">{TALLY.flatMap(k => rows(k).map(r => <i key={r.test} className={k} />))}</div>
        <div className="tiers">{TALLY.filter(k => rows(k).length).map(k => <button key={k} className={k} onClick={() => document.getElementById(k === 'urgent' ? 'at-home' : `tier-${k}`)?.scrollIntoView({ behavior: 'smooth' })}><b className="n">{rows(k).length}</b> {x(TIER[k])}</button>)}</div></div>}
    </section>
    {ageYears(person.dob) >= 60 && <div className="easier"><p><b>{t('simple')}.</b> {t('simpleWhy')}</p><button onClick={onSimple}>{t('openIt')}</button></div>}
    <BackupNudge />
    <section id="at-meds">
      <Lead title={t('dosesToday')}><button className={doses.length ? 'go' : 'main'} onClick={() => go('add-med')}><Icon n="plus" />{t('addMed')}</button>{mine.length > 0 && link('meds', 'allMeds')}{link('lookup', 'lookup')}</Lead>
      <div>{doses.length ? <ul className="doses">{doses.map(({ m, time, key }) => {
        const done = !!data.taken[key], late = !done && time < now;
        return <li key={key} className={`${done ? 'done' : ''} ${late ? 'past' : ''} ${key === next?.key ? 'next' : ''}`}><label><input type="checkbox" checked={done} onChange={() => toggle(key)} />
          <span className="time">{clock(time)}</span><span className="what"><b>{m.name} {m.dose}</b><small>{x(FOOD[m.food])}</small>{warned.has(m.id) && <small className="now">{t('stopCurrent')}</small>}</span>{done ? <em>{t('taken')}</em> : late ? <em className="late">{t('late')}</em> : null}</label></li>;
      })}</ul> : <p>{t('noDoses')}</p>}</div>
    </section>
    {list.length > 0 && <section id="at-reports">
      <Lead title={t('yourResults')}><button className="go" onClick={() => go('add-report')}><Icon n="plus" />{t('addReport')}</button>{link('reports', 'allReports')}</Lead>
      <div className="groups">{([null, 'improve', 'ok'] as const).map(k => rows(k).length > 0 && <div key={k ?? 'none'} id={`tier-${k}`} className={`group ${k ?? ''}`}>{k && <h3>{x(TIER[k])}</h3>}<ul className="results">{rows(k).map(r => <ResultRow key={r.test} r={r} />)}</ul></div>)}</div>
    </section>}
    {list.length > 0 && <section id="at-body"><Lead title={t('bodyTitle')} sub={t('bodyWhy')} /><BodyMap key={person.id} calm /></section>}
    {child && <section><Lead title={t('vaccines')}>{link('vaccines', 'seeAll')}</Lead>
      <div><p>{vax.length ? <><b>{vax.length}</b> {t('vaxLeft')}: {vax.slice(0, 4).map(r => r.v.name).join(', ')}{vax.length > 4 && ' …'}</> : t('vaxWhy')}</p></div></section>}
    <section id="at-sos"><Lead title={t('sos')} sub={t('sosWhy')} /><EmergencyCard /></section>
  </>;
}
