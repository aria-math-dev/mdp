import { useEffect, useRef, useState } from 'react';
import { Figure } from './Body';
import { fmt, rangeText, useT } from '../ctx';
import { TIER, type Key } from '../i18n';
import { healthyRange, latest, TEST, worst, type Reading } from '../core/labs';
import { ageYears } from '../core/dates';
import { sampleData } from '../core/sample';

/** The page's own order: how the paper folds in three, and which rows are on each part. */
const PARTS = [['k', 'hba1c'], ['fbs', 'creat', 'egfr', 'hb'], ['na', 'tsh']];
/** Numbers that leave the paper. The board is 40 by 40: [test, row's y on the paper, where its slip lands, where its organ is]. */
const FLY = [['k', 12.2, [0, 9], [20.6, 19.2]], ['hb', 23.4, [30, 9.500], [27.2, 21]], ['hba1c', 14.4, [30, 26.500], [22.2, 25.200]], ['creat', 18.9, [0, 30], [18, 29.600]]] as const;
const STEPS: [Key, Key][] = [['s1', 's1why'], ['check', 's2why'], ['bodyTitle', 'bodyShow'], ['s3', 's3why']];
/** How far down the story each step begins, and where to stop for it. */
const FROM = [0, .25, .5, .77], REST = [.2, .44, .73, .95];

const part = (p: number, a: number, b: number) => { const v = Math.min(1, Math.max(0, (p - a) / (b - a))); return v * v * (3 - 2 * v); };

/** Scrolling turns a folded paper report into answers: it opens, is read, and its numbers land on the body. */
export function Story() {
  const { t, x } = useT(), box = useRef<HTMLElement>(null), board = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0), [lit, setLit] = useState(false);
  const [{ who, list }] = useState(() => { const d = sampleData(), who = d.profiles[0]; return { who, list: latest(d.reports, who) }; });
  const by = (id: string) => list.find(r => r.test === id)!;
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion:reduce)'); let frame = 0, now = -1; const last: Record<string, string> = {};
    const show = (p: number) => {
      const s = board.current!.style;
      for (const [k, a, b] of [['open', -.12, .17], ['read', .25, .42], ['fly', .5, .71], ['say', .77, .88]] as const) { const v = part(p, a, b).toFixed(3); if (last[k] !== v) s.setProperty(`--${k}`, last[k] = v); }
      setStep(FROM.findLastIndex(f => p >= f) < 0 ? 0 : FROM.findLastIndex(f => p >= f)); setLit(p > .66);
    };
    const look = () => { const r = box.current!.getBoundingClientRect(); return Math.min(1, Math.max(-.2, -r.top / Math.max(1, r.height - innerHeight))); };
    const run = () => { frame = 0; if (!box.current) return; // the page can go while a frame is waiting
      const to = look(); now += (to - now) * .22; if (Math.abs(to - now) < .0008) now = to; show(now); if (now !== to) frame = requestAnimationFrame(run); };
    const kick = () => { if (!box.current) return; if (still.matches) show(1); else frame ||= requestAnimationFrame(run); };
    now = look(); kick();
    addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); still.addEventListener('change', kick);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', kick); removeEventListener('resize', kick); still.removeEventListener('change', kick); };
  }, []);
  const jump = (i: number) => { const e = box.current!; scrollTo({ top: e.getBoundingClientRect().top + scrollY + REST[i] * (e.offsetHeight - innerHeight), behavior: 'smooth' }); };
  const row = (r: Reading) => <div key={r.test} className="r"><span>{x(TEST[r.test].name)}</span><b className={FLY.some(f => f[0] === r.test) ? 'goes' : ''}>{fmt(r.value)}</b><span>{rangeText(healthyRange(r, who, r.date))}</span></div>;

  return <section id="w-how" className="story" ref={box}><i id="w-body" /><div className="held"><div className="wide">
    <div className="tell"><h2>{t('stepsTitle')}</h2>
      <ol>{STEPS.map(([a, b], i) => <li key={a} className={i === step ? 'on' : ''}><h3>{t(a)}</h3><p>{t(b)}</p></li>)}</ol>
      <div className="rail">{STEPS.map(([a], i) => <button key={a} className={i <= step ? 'done' : ''} aria-label={t(a)} aria-current={i === step ? 'step' : undefined} onClick={() => jump(i)} />)}</div></div>
    <div className="board" ref={board} aria-hidden="true">
      <div className="man"><Figure tier={r => lit ? worst(list.filter(q => TEST[q.test].region === r).map(q => q.tier)) : null} /></div>
      <svg className="ties" viewBox="0 0 40 40">{FLY.map(([id, , [sx, sy], [ox, oy]]) => <path key={id} pathLength="1" className={by(id).tier!} d={`M${sx ? sx : 9.800} ${sy + 1.4}L${ox} ${oy}`} />)}</svg>
      <div className="sheet">{PARTS.map((ids, i) => <div key={i} className={`fold f${i}`}><div className="face">
        {i === 0 && <><div className="lab"><b>{who.name}, {ageYears(who.dob)}</b><i /></div><div className="r top3"><span>{t('colTest')}</span><span>{t('colResult')}</span><span>{t('healthy')}</span></div></>}
        {ids.map(id => row(by(id)))}{i === 2 && <div className="sign"><i /><i /><i /></div>}</div></div>)}
        <i className="scan" /></div>
      <div className="frame"><i /><i /><i /><i /></div>
      {FLY.map(([id, y, [ex, ey]], i) => { const r = by(id); return <div key={id} className={`slip ${r.tier}`} style={{ '--i': i, '--sx': 21, '--sy': y, '--ex': ex, '--ey': ey + 1.4 } as object}><b>{fmt(r.value)}</b><div><span>{x(TEST[id].name)}</span><strong>{x(TIER[r.tier!])}</strong></div></div>; })}
    </div>
  </div></div></section>;
}
