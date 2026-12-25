import { useEffect, useState } from 'react';
import { fmt, Icon, rangeText, useApp, useT } from '../ctx';
import { FOOD } from '../i18n';
import { healthyRange, latest, TEST, worst } from '../core/labs';
import { checkDrug, DRUG, isActive } from '../core/meds';
import { today } from '../core/dates';

/** Only voices that live on the phone: others send the words to a company to be spoken. */
function useVoice(lang: string) {
  const find = () => 'speechSynthesis' in window ? speechSynthesis.getVoices().find(v => v.localService && v.lang.toLowerCase().startsWith(lang)) : undefined;
  const [voice, set] = useState(find);
  useEffect(() => {
    set(find); if (!('speechSynthesis' in window)) return;
    const f = () => set(find); speechSynthesis.addEventListener?.('voiceschanged', f);
    return () => { speechSynthesis.removeEventListener?.('voiceschanged', f); speechSynthesis.cancel(); };
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return voice;
}

/** For someone who wants three answers and nothing else: am I all right, what do I take, whom do I call. */
export function Simple({ onAll }: { onAll: () => void }) {
  const { data, person, update } = useApp(), { t, x, clock, lang } = useT(), voice = useVoice(lang);
  const list = latest(data.reports, person), top = worst(list.map(r => r.tier)), day = today(), now = new Date().toTimeString().slice(0, 5);
  const mine = data.meds.filter(m => m.profileId === person.id), bad = list.filter(r => r.tier === 'urgent');
  const doses = mine.filter(m => isActive(m)).flatMap(m => m.times.map(time => ({ m, time, key: `${m.id}|${day}|${time}` }))).sort((a, b) => a.time.localeCompare(b.time));
  const left = doses.filter(d => !data.taken[d.key]), warned = (m: typeof mine[number]) => !!m.drug && checkDrug(DRUG[m.drug], person, mine.filter(o => o.id !== m.id), list).some(a => a.level === 'stop');
  const mark = (key: string, on: boolean) => update(d => { const taken = { ...d.taken }; if (on) taken[key] = true; else delete taken[key]; return { ...d, taken }; });
  const state = t(!list.length ? 'noReport' : top === 'urgent' ? 'seeDoctor' : top === 'improve' ? 'someWork' : top === 'ok' ? 'allGood' : 'noTier');
  const line = (r: typeof bad[number]) => `${x(TEST[r.test].name)} ${fmt(r.value)}`;
  const read = () => {
    const u = new SpeechSynthesisUtterance([state, ...(bad.length ? [t('evenWell'), ...bad.map(line)] : []), t('dosesToday'), ...(left.length ? left.map(d => `${clock(d.time)}, ${d.m.name} ${d.m.dose}. ${x(FOOD[d.m.food])}. ${warned(d.m) ? t('stopCurrent') : ''}`) : [t(doses.length ? 'allTaken' : 'noDoses')])].join('. '));
    u.voice = voice!; u.lang = voice!.lang; u.rate = .88; speechSynthesis.cancel(); speechSynthesis.speak(u);
  };
  return <div className="simple">
    <section className={`now-state ${top ?? 'none'}`}><p>{person.name}</p><h1>{state}</h1>
      {bad.map(r => { const range = rangeText(healthyRange(r, person, r.date)); return <p key={r.test} className="why"><b>{line(r)}</b> {TEST[r.test].unit}{range && <small>{t('healthy')} {range}</small>}</p>; })}
      {voice && <button className="read" onClick={read}><Icon n="sound" />{t('readMe')}</button>}</section>
    <section><h2>{t('dosesToday')}</h2>{doses.length ? <ul>{doses.map(({ m, time, key }) => { const done = !!data.taken[key];
      return <li key={key} className={done ? 'done' : ''}><div><span>{clock(time)}</span><b>{m.name} {m.dose}</b><small>{x(FOOD[m.food])}</small>{!done && time < now && <em>{t('late')}</em>}{warned(m) && <strong>{t('stopCurrent')}</strong>}</div>
        <button aria-pressed={done} onClick={() => mark(key, !done)}><Icon n="check" />{t(done ? 'taken' : 'takeIt')}</button></li>; })}</ul> : <p>{t('noDoses')}</p>}</section>
    <section className="calls">{person.contactPhone && <a className="button" href={`tel:${person.contactPhone.replace(/[^\d+]/g, '')}`}><Icon n="phone" />{t('callWho')}: {person.contactName || person.contactPhone}</a>}
      <a className="button sos" href="tel:112"><Icon n="phone" />{t('call112')}</a><button className="plain" onClick={onAll}>{t('showAll')}</button></section></div>;
}
