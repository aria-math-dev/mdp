import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppCtx, DEMO_PAGE, Icon, LangCtx, Mark, useT, type App } from './ctx';
import { initStore, release, Vault } from './core/vault';
import { isInstalled } from './core/install';
import { LANGS, MAX_PROFILES, type Data, type Lang } from './core/types';
import { ageYears, today } from './core/dates';
import { Lock } from './views/Lock';
import { Home } from './views/Home';
import { AddReport, Reports } from './views/Reports';
import { Body } from './views/Body';
import { AddMed, Lookup, Meds } from './views/Meds';
import { Vaccines } from './views/Vaccines';
import { Emergency } from './views/Emergency';
import { DoctorView, Settings } from './views/Settings';
import { Person } from './views/Person';
import { ReceivePerson } from './views/Share';
import { Privacy } from './views/Privacy';
import { Simple } from './views/Simple';
import { Plans } from './views/Plans';
import { Bell, Due } from './views/Remind';
import { forgetDemo, isOn, keep, slotsOf } from './core/remind';
import { noteChange } from './core/backup';
import { isSample } from './views/Backup';

const IDLE_MS = 5 * 60_000;
const pref = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const setPref = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export function Root() {
  const [lang, setLang] = useState<Lang>(() => {
    const want = pref('vitalis-lang') ?? navigator.language.slice(0, 2);
    return LANGS.find(l => l.id === want)?.id ?? 'en';
  });
  const [big, setBig] = useState(pref('vitalis-big') === '1');
  const [light, setLight] = useState(pref('vitalis-look') === 'light');
  const [store, setStore] = useState<{ keeps: boolean; exists: boolean } | null>(null);
  const [open, setOpen] = useState<{ vault: Vault; data: Data } | null>(null);
  // The website opens first. Someone using their own records, or the installed app, goes to the unlock page instead.
  const [door, setDoor] = useState(isInstalled);
  const refresh = useCallback(async () => { const keeps = await initStore(); setStore({ keeps, exists: await Vault.exists() }); }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { document.documentElement.lang = lang; setPref('vitalis-lang', lang); }, [lang]);
  useEffect(() => { document.documentElement.classList.toggle('big', big); setPref('vitalis-big', big ? '1' : '0'); }, [big]);
  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'; setPref('vitalis-look', light ? 'light' : 'dark');
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#6b0d14' : '#141213');
  }, [light]);
  const ctx = useMemo(() => ({ lang, setLang, big, setBig, light, setLight }), [lang, big, light]);
  return <LangCtx value={ctx}>
    <Bell open={!!open} />
    {!store ? null : open
      ? <Main vault={open.vault} initial={open.data} onLock={() => { setDoor(!open.vault.temporary); forgetDemo(); release(); setOpen(null); void refresh(); }} />
      : <Lock door={door} setDoor={setDoor} exists={store.exists} keeps={store.keeps} onOpen={async v => setOpen({ vault: v, data: await v.load() })} onChange={refresh} />}
  </LangCtx>;
}

/** The main page is one long scroll; each tab is a shortcut to its section there, in page order. */
const TABS = ['home', 'meds', 'reports', 'body', 'sos'] as const;
const SCREENS = ['home', 'reports', 'body', 'meds', 'sos', 'add-report', 'add-med', 'lookup', 'vaccines', 'options', 'edit-person', 'new-person', 'privacy', 'plans'];

function Main({ vault, initial, onLock }: { vault: Vault; initial: Data; onLock: () => void }) {
  const { t } = useT();
  const [data, setData] = useState(initial);
  const [who, setWho] = useState(initial.profiles[0]?.id ?? '');
  const [screen, setScreen] = useState('home');
  const [failed, setFailed] = useState(false);
  // One device can belong to the person who wants the simple screen. The demo forgets it, so the next visitor sees everything.
  const [simple, setSimple] = useState(!vault.temporary && !isSample() && pref('vitalis-simple') === '1');
  const makeSimple = (v: boolean) => { setSimple(v); if (!vault.temporary && !isSample()) setPref('vitalis-simple', v ? '1' : '0'); go('home'); };
  const [doctorUntil, setDoctorUntil] = useState<number | null>(null);
  const ref = useRef(data), jump = useRef<string | null>(null), [at, setAt] = useState<string>('home');

  const update = useCallback((f: (d: Data) => Data) => {
    ref.current = f(ref.current); setData(ref.current);
    if (isOn(vault.temporary)) keep(slotsOf(ref.current, today()), vault.temporary);
    if (!vault.temporary) noteChange();
    vault.save(ref.current).then(() => setFailed(false), () => setFailed(true));
  }, [vault]);
  const lock = useCallback(() => { void vault.settled().then(onLock); }, [vault, onLock]);

  // The phone's back button moves between screens.
  const go = useCallback((s: string) => { if (location.hash !== `#${s}`) location.hash = s; setScreen(s); scrollTo(0, 0); }, []);
  useEffect(() => {
    const f = () => {
      const s = location.hash.slice(1), id = jump.current; jump.current = null;
      setScreen(SCREENS.includes(s) ? s : 'home');
      if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView()); else scrollTo(0, 0);
    };
    history.replaceState(null, '', '#home');
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f);
  }, []);

  // Lock after five idle minutes. Clock time is compared so sleep counts too.
  useEffect(() => {
    let last = Date.now();
    const touch = () => { if (Date.now() - last < IDLE_MS) last = Date.now(); };
    const look = () => { if (Date.now() - last >= IDLE_MS) lock(); };
    const events = ['pointerdown', 'keydown', 'scroll'] as const;
    events.forEach(e => addEventListener(e, touch, { passive: true }));
    document.addEventListener('visibilitychange', look);
    const id = setInterval(look, 5000);
    return () => { events.forEach(e => removeEventListener(e, touch)); document.removeEventListener('visibilitychange', look); clearInterval(id); };
  }, [lock]);

  // Which section of the main page is on screen.
  useEffect(() => {
    const look = () => {
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      const seen = TABS.filter(s => { const e = document.getElementById(`at-${s}`); return e && (end || e.getBoundingClientRect().top < innerHeight * .4); });
      setAt((scrollY > 4 && seen.at(-1)) || 'home');
    };
    look(); addEventListener('scroll', look, { passive: true }); return () => removeEventListener('scroll', look);
  }, [screen, who]);

  const person = data.profiles.find(p => p.id === who) ?? data.profiles[0];
  const app: App = { data, person, vault, update, go, pick: setWho, lock };

  if (person && doctorUntil) return <AppCtx value={app}><DoctorView until={doctorUntil} /></AppCtx>;
  if (!person) return <AppCtx value={app}><main className="page"><Person first />{!DEMO_PAGE && <ReceivePerson />}</main></AppCtx>;

  // The vaccine schedule is for children; switching to an adult goes back to their own page.
  const shown = screen === 'vaccines' && ageYears(person.dob) >= 18 ? 'home' : screen;
  const view = {
    home: simple ? <Simple key={person.id} onAll={() => makeSimple(false)} /> : <Home onSimple={() => makeSimple(true)} />, reports: <Reports key={person.id} />, body: <Body key={person.id} />, meds: <Meds />, sos: <Emergency />, 'add-report': <AddReport key={person.id} />, 'add-med': <AddMed key={person.id} />,
    lookup: <Lookup />, vaccines: <Vaccines />, options: <Settings onDoctor={m => setDoctorUntil(Date.now() + m * 60_000)} simple={simple} onSimple={makeSimple} />, 'edit-person': <Person key={person.id} edit={person} />, 'new-person': <Person />, privacy: <Privacy back={() => go('options')} />, plans: <Plans back={() => go('options')} />,
  }[shown] ?? null;
  const toSection = (s: string) => {
    if (shown === 'home' && screen === 'home') { const e = document.getElementById(`at-${s}`); if (s === 'home') scrollTo({ top: 0, behavior: 'smooth' }); else if (e) e.scrollIntoView({ behavior: 'smooth' }); else go(s); return; }
    if (s !== 'home') jump.current = `at-${s}`;
    go('home');
  };
  const tab = shown === 'home' ? at : screen === 'add-report' ? 'reports' : ['add-med', 'lookup'].includes(screen) ? 'meds' : shown;

  return <AppCtx value={app}>
    <header className="top">
      <button className="brand" onClick={() => go('home')}><Mark />Vitalis</button>
      <button className="gear" onClick={() => go('options')} aria-label={t('settings')}><Icon n="gear" /></button>
      <nav className="people" aria-label={t('people')}>
        {data.profiles.map(p => <button key={p.id} aria-pressed={p.id === person.id} onClick={() => { setWho(p.id); if (/^(add-|edit-|new-)/.test(screen)) go('home'); }}>{p.name}</button>)}
        {data.profiles.length < MAX_PROFILES && <button className="add" onClick={() => go('new-person')} aria-label={t('addPerson')}><Icon n="plus" /></button>}
      </nav>
    </header>
    <Due />
    {failed && <p className="bar" role="alert">{t('saveFail')}</p>}
    <main className={`page ${shown}`}>{view}<p className="fine">{t('disclaimer')}</p></main>
    {!(simple && shown === 'home') && <nav className="tabs">{TABS.map(s => <button key={s} aria-current={tab === s ? 'page' : undefined} onClick={() => toSection(s)}><Icon n={s} /><span>{t(s)}</span></button>)}</nav>}
  </AppCtx>;
}
