import { useEffect, useRef, useState } from 'react';
import { DEMO_PAGE, Icon, save, useApp, useT } from '../ctx';
import { calendarKey, ics } from '../core/calendar';
import { askAgain, dueNow, isOn, keep, notify, shouldRing, slotsOf } from '../core/remind';
import { today } from '../core/dates';
import { latest } from '../core/labs';
import { checkDrug, DRUG, isCurrent } from '../core/meds';
import type { Med } from '../core/types';

const TICK = 15_000;

const CAL = 'vitalis-calendar';
/** Two ways to be told: the phone's calendar, which rings with the app closed, and this app while it is open. */
export function Remind() {
  const { data, vault } = useApp(), { t } = useT();
  const [on, setOn] = useState(() => isOn(vault.temporary)), [blocked, setBlocked] = useState(() => 'Notification' in window && Notification.permission === 'denied');
  const meds = data.meds.filter(m => isCurrent(m) && m.times.length), key = calendarKey(meds);
  const [made, setMade] = useState<string | null>(() => { if (vault.temporary) return null; try { return localStorage.getItem(CAL); } catch { return null; } }), [fresh, setFresh] = useState(false);
  const add = () => { save('vitalis-alarms.ics', ics(meds, t('medTime')), 'text/calendar'); setMade(key); setFresh(true); if (!vault.temporary) try { localStorage.setItem(CAL, key); } catch { /* private window */ } };
  const turn = async (v: boolean) => {
    keep(v ? slotsOf(data, today()) : null, vault.temporary); setOn(v); dispatchEvent(new Event('vitalis-remind'));
    if (v && !DEMO_PAGE) setBlocked(!('Notification' in window) || await Notification.requestPermission().catch(() => 'denied') !== 'granted');
  };
  const old = made !== null && made !== key;
  return <div className="notice remind"><b>{t('neverMiss')}</b>{!DEMO_PAGE && (meds.length > 0 || old) && <><p>{t(old ? 'calOld' : 'calOnce')}</p><button className={made === key ? '' : 'main'} onClick={add}>{t('calendar')}</button>{fresh && <p role="status">{t('calDone')}</p>}</>}
    <label className="tick"><input type="checkbox" checked={on} onChange={e => void turn(e.target.checked)} />{t('remind')}</label><p>{t('remindWhy')}</p>{on && blocked && <p role="status">{t('remindNo')}</p>}</div>;
}

/** Runs for as long as the page is open, locked or not. While locked it can say only that something is due. */
export function Bell({ open }: { open: boolean }) {
  const { t } = useT(), last = useRef(Date.now()), [due, setDue] = useState(false);
  const say = useRef(() => {}); say.current = () => { void notify(t('dueTitle'), t('dueOpen')); if (!open) setDue(true); }; // while unlocked, <Due> shows it and knows what was taken
  useEffect(() => {
    // After a long sleep, look back one hour at most.
    const look = () => { const now = Date.now(), from = Math.max(last.current, now - 60 * 60_000); last.current = now; if (shouldRing(from, now)) say.current(); };
    const id = setInterval(look, TICK); document.addEventListener('visibilitychange', look);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', look); };
  }, []);
  useEffect(() => { if (open) setDue(false); }, [open]);
  return due && !open ? <div className="due locked" role="alert"><p><b>{t('dueTitle')}.</b> {t('dueOpen')}</p><button onClick={() => setDue(false)}>{t('hide')}</button></div> : null;
}

/** While unlocked: what is due, for whom, and one tap to tick it. */
export function Due() {
  const { data, vault, update } = useApp(), { t, clock } = useT(), [now, setNow] = useState(Date.now), [quiet, setQuiet] = useState<Record<string, number>>({});
  useEffect(() => {
    const f = () => setNow(Date.now()), id = setInterval(f, TICK); addEventListener('vitalis-remind', f); document.addEventListener('visibilitychange', f);
    return () => { clearInterval(id); removeEventListener('vitalis-remind', f); document.removeEventListener('visibilitychange', f); };
  }, []);
  const list = isOn(vault.temporary) ? dueNow(data, now).filter(d => !(quiet[d.key] > now)) : [];
  if (!list.length) return null;
  // The same warning as on the main page: a reminder must not read as "this one is fine".
  const warned = (m: Med) => { const p = data.profiles.find(q => q.id === m.profileId); return !!p && !!m.drug && checkDrug(DRUG[m.drug], p, data.meds.filter(o => o.profileId === p.id && o.id !== m.id), latest(data.reports, p)).some(a => a.level === 'stop'); };
  const wait = () => { const till = Date.now() + 10 * 60_000; setQuiet(q => ({ ...q, ...Object.fromEntries(list.map(d => [d.key, till])) })); askAgain(10); };
  return <div className="due" role="alert"><p><b>{t('dueTitle')}</b></p>
    <ul>{list.map(({ m, t: time, key }) => <li key={key}><span><b>{data.profiles.find(p => p.id === m.profileId)?.name}</b> {[m.name, m.dose].filter(Boolean).join(' ')}, {clock(time)}{warned(m) && <strong>{t('stopCurrent')}</strong>}</span>
      <button onClick={() => update(d => ({ ...d, taken: { ...d.taken, [key]: true } }))}><Icon n="check" />{t('takeIt')}</button></li>)}</ul>
    <button className="plain" onClick={wait}>{t('in10')}</button></div>;
}
