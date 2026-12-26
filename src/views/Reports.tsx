import { bigReport, hardPage, LIMIT } from '../core/limits';
import { useMemo, useState, type ChangeEvent } from 'react';
import { DEMO_PAGE, Field, fmt, Head, Icon, TierGroups, useApp, useT } from '../ctx';
import { KIND } from '../i18n';
import { healthyRange, judge, latest, readings, TEST, TESTS } from '../core/labs';
import { extract, readFile, type Extracted } from '../core/extract';
import { DRUG } from '../core/meds';
import { sampleReport } from '../core/sample';
import { isDate, today } from '../core/dates';
import { uid, type DocKind, type Report } from '../core/types';
import { Trend } from './Trend';
import { Glance } from './Glance';

export function Reports() {
  const { data, person, go, update, vault } = useApp(), { t, x, day } = useT();
  const [open, setOpen] = useState<string | null>(null), [view, setView] = useState<'now' | 'dates' | 'time'>('now'), [sure, setSure] = useState(false);
  const mine = data.reports.filter(r => r.profileId === person.id).sort((a, b) => b.date.localeCompare(a.date));
  const all = useMemo(() => readings(data.reports, person), [data.reports, person]);
  const report = mine.find(r => r.id === open);

  if (report) {
    const show = async () => {
      const f = await vault.getFile(report.fileId!); if (!f) return;
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([f.bytes], { type: f.type }));
      a.target = '_blank'; a.rel = 'noopener'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    };
    return <><Head title={report.title} sub={`${x(KIND[report.kind])} · ${day(report.date)}`} back={() => { setOpen(null); setSure(false); }} />
      <TierGroups list={report.results.map(r => ({ ...r, ...judge(r, person, report.date), date: report.date, reportId: report.id }))} />
      <div className="row">{report.fileId && !DEMO_PAGE && <button onClick={show}>{t('openFile')}</button>}
        {sure ? <><span>{t('sureDelete')}</span><button className="danger" onClick={() => {
          update(d => ({ ...d, reports: d.reports.filter(r => r.id !== report.id) })); if (report.fileId) void vault.deleteFile(report.fileId); setOpen(null); setSure(false);
        }}>{t('remove')}</button><button onClick={() => setSure(false)}>{t('cancel')}</button></> : <button className="plain" onClick={() => setSure(true)}>{t('remove')}</button>}</div></>;
  }
  const tests = TESTS.filter(k => all.some(r => r.test === k.id));
  return <><Head title={t('reports')} aside={mine.length > 0 && <Glance list={latest(data.reports, person)} />}><button className="main" onClick={() => go('add-report')}><Icon n="plus" />{t('addReport')}</button></Head>
    {!mine.length ? <p className="empty">{t('noReportWhy')}</p> : <>
      <div className="views" role="group">{([['now', 'latest'], ['time', 'trends'], ['dates', 'byReport']] as const).map(([v, k]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{t(k)}</button>)}</div>
      {view === 'now' && <TierGroups list={latest(data.reports, person)} />}
      {view === 'time' && <div className="trends">{tests.map(k => <Trend key={k.id} test={k} list={all.filter(r => r.test === k.id)} person={person} />)}</div>}
      {view === 'dates' && <ul className="list">{mine.map(r => <li key={r.id}><button onClick={() => setOpen(r.id)}><b>{r.title}</b><small>{x(KIND[r.kind])} · {day(r.date)}{r.results.length > 0 && ` · ${r.results.length}`}</small></button></li>)}</ul>}
    </>}</>;
}

interface Row { key: string; test: string; value: string; lo: string; hi: string; unsure: boolean; line: string; pic?: string; seen?: boolean }
const n = (s: string) => s.trim() === '' ? undefined : Number(s);

export function AddReport() {
  const [lost, setLost] = useState(false); // the file did not fit on the device
  const { data, person, go, update, vault } = useApp(), { t, x } = useT();
  const [step, setStep] = useState<'pick' | 'reading' | 'recognising' | 'check'>('pick');
  const [text, setText] = useState(''), [file, setFile] = useState<File | null>(null), [error, setError] = useState<'readFail' | 'tooBig' | null>(null);
  const [rows, setRows] = useState<Row[]>([]), [kind, setKind] = useState<DocKind>('lab'), [title, setTitle] = useState(''), [date, setDate] = useState(today()), [dateUnsure, setDateUnsure] = useState(false);
  const [drugs, setDrugs] = useState<string[]>([]), [sure, setSure] = useState(false), [poor, setPoor] = useState(false);

  const review = (e: Extracted) => {
    setPoor(hardPage(e.results));
    setRows(e.results.map(r => ({ key: r.test, test: r.test, value: String(r.value), lo: r.refLo?.toString() ?? '', hi: r.refHi?.toString() ?? '', unsure: r.unsure, line: r.line, pic: r.pic })));
    setKind(e.kind); setDrugs(e.drugs); setDate(e.date ?? today()); setDateUnsure(e.dateUnsure ?? (!e.date && e.results.length > 0)); setTitle(x(KIND[e.kind])); setSure(false); setLost(false); setStep('check');
  };
  const load = async (f: File) => {
    if (bigReport(f)) return setError('tooBig');
    setError(null); setFile(f); setStep('reading');
    try { review(await readFile(f, setStep)); } catch (e) { console.error(e); setError('readFail'); setStep('pick'); }
  };
  const take = (e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) void load(f); e.target.value = ''; };
  const edit = (key: string, p: Partial<Row>) => { setRows(rs => rs.map(r => r.key === key ? { ...r, ...p } : r)); setSure(false); };
  const bad = (r: Row) => { const v = n(r.value), [lo, hi] = TEST[r.test].plausible; return v == null || Number.isNaN(v) || v < lo || v > hi; };
  const badRange = (r: Row) => { const a = n(r.lo), b = n(r.hi); return Number.isNaN(a) || Number.isNaN(b) || (a != null && b != null && a >= b); };
  // A number far from the last one is either news or a misread. Both deserve a second look.
  const before = useMemo(() => new Map(latest(data.reports, person).map(r => [r.test, r.value])), [data.reports, person]);
  const jump = (r: Row) => { const v = n(r.value), b = before.get(r.test); return v && b && Math.max(v / b, b / v) >= 1.7 ? b : null; };
  // Outside the range printed on the paper, or ours if none is printed. It may be true, and then it matters most; from a photo it may be a misread.
  const outside = (r: Row) => { const v = n(r.value); if (v == null || Number.isNaN(v) || bad(r)) return false; const [lo, hi] = r.lo || r.hi ? [n(r.lo), n(r.hi)] : healthyRange({ test: r.test, value: v }, person, isDate(date) ? date : today()); return (lo != null && v < lo) || (hi != null && v > hi); };
  // Decided once, when the page is read, so removing the doubtful numbers does not let the rest through. On such a page even the ones that look sure need a person's eye.
  const hard = !!file && poor;
  const look = (r: Row) => hard && !!r.line || r.unsure || jump(r) != null || !!r.pic && outside(r);
  const ok = isDate(date) && date <= today() && !rows.some(r => bad(r) || badRange(r) || look(r) && !r.seen) && (rows.length ? sure : !!file || !!text.trim());

  const store = async (keep = file) => {
    setLost(false);
    const report: Report = { id: uid(), profileId: person.id, date, kind, title: title.trim() || x(KIND[kind]), results: rows.map(r => ({ test: r.test, value: n(r.value)!, refLo: n(r.lo), refHi: n(r.hi) })) };
    if (keep) {
      report.fileId = uid(); report.fileName = keep.name; report.fileType = keep.type;
      // Someone may throw the paper away, so a file that was not kept is said before anything is saved.
      try { await vault.putFile(report.fileId, { bytes: new Uint8Array(await keep.arrayBuffer()), type: keep.type }); } catch { return setLost(true); }
    }
    update(d => ({ ...d, reports: [...d.reports, report] })); go(kind === 'prescription' ? 'add-med' : 'reports');
  };

  if (step === 'reading' || step === 'recognising') return <div className="wait" role="status"><div className="pulse" /><p>{t(step)}</p></div>;
  if (step === 'pick') return <><Head title={t('addReport')} sub={person.name} back={() => go('reports')} />
    {error && <p className="error" role="alert">{t(error)}</p>}
    {!DEMO_PAGE && <label className="snap"><input type="file" accept="image/*" capture="environment" onChange={take} /><Icon n="camera" /><b>{t('snap')}</b><small>{t('snapWhy')}</small></label>}
    <label className="drop"><input type="file" accept={DEMO_PAGE ? '.pdf,.txt' : 'image/*,.pdf,.txt'} onChange={take} /><Icon n="reports" /><b>{DEMO_PAGE ? 'PDF' : t('choose')}</b><small>{t('chooseWhy')}</small></label>
    <Field label={t('orPaste')}><textarea id="report-text" rows={6} maxLength={LIMIT.paste} value={text} onChange={e => setText(e.target.value)} /></Field>
    <div className="row"><button className="main" disabled={!text.trim()} onClick={() => { setFile(null); review(extract(text)); }}>{t('read')}</button><button onClick={() => setText(sampleReport())}>{t('sample')}</button>
      <button className="plain" onClick={() => { setFile(null); review({ kind: 'lab', date: null, results: [], drugs: [] }); }}>{t('byHand')}</button></div></>;

  return <><Head title={t('check')} sub={rows.length ? t('checkWhy') : t('noneFound')} back={() => setStep('pick')} />
    {!rows.length && file?.type.startsWith('image/') && <p className="warn" role="status">{t('retake')}</p>}
    {hard && <div className="notice"><p>{t('hardPhoto')}</p><button onClick={() => setStep('pick')}>{t('again')}</button></div>}
    <div className="grid3"><Field label={t('kind')}><select value={kind} onChange={e => setKind(e.target.value as DocKind)}>{(Object.keys(KIND) as DocKind[]).map(k => <option key={k} value={k}>{x(KIND[k])}</option>)}</select></Field>
      <Field label={t('title')}><input value={title} onChange={e => setTitle(e.target.value)} /></Field><Field label={t('date')}><input type="date" max={today()} value={date} onChange={e => { setDate(e.target.value); setDateUnsure(false); }} /></Field></div>
    {dateUnsure && <p className="warn">{t('date')}: {t('unsure')}</p>}
    <ul className="checks">{rows.map(r => <li key={r.key} className={look(r) && !r.seen ? 'unsure' : ''}>
      <div className="line"><b>{x(TEST[r.test].name)}</b><button className="plain" onClick={() => { setRows(rs => rs.filter(q => q.key !== r.key)); setSure(false); }}>{t('remove')}</button></div>
      {r.pic && <img className="strip" src={r.pic} alt={`${t('from')}: ${r.line}`} />}
      <div className="nums"><label><input inputMode="decimal" aria-label={x(TEST[r.test].name)} aria-invalid={r.value !== '' && bad(r)} value={r.value} onChange={e => edit(r.key, { value: e.target.value.replace(/,/g, '') })} /> {TEST[r.test].unit}</label>
        <span><small>{t('labRange')}</small><input inputMode="decimal" aria-label={`${t('labRange')} ${t('low')}`} placeholder={t('low')} aria-invalid={badRange(r)} value={r.lo} onChange={e => edit(r.key, { lo: e.target.value })} /> – <input inputMode="decimal" aria-label={`${t('labRange')} ${t('high')}`} placeholder={t('high')} aria-invalid={badRange(r)} value={r.hi} onChange={e => edit(r.key, { hi: e.target.value })} /></span></div>
      {r.value !== '' && bad(r) && <p className="error">{t('badNumber')}</p>}
      {r.unsure && <p className="warn">{t('unsure')}</p>}{outside(r) && <p className="warn">{t('outside')}</p>}{jump(r) != null && <p className="warn">{t('bigChange')} {fmt(jump(r)!)} {TEST[r.test].unit}</p>}
      {look(r) && <label className="seen"><input type="checkbox" checked={!!r.seen} onChange={e => edit(r.key, { seen: e.target.checked })} />{t('seen')}</label>}{r.line && !r.pic && <small className="src">{t('from')}: {r.line}</small>}</li>)}</ul>
    <Field label={t('addTest')}><select value="" onChange={e => { const id = e.target.value; if (id) { setRows(rs => [...rs, { key: id, test: id, value: '', lo: '', hi: '', unsure: false, line: '' }]); setSure(false); } }}><option value="" />{TESTS.filter(k => !rows.some(r => r.test === k.id)).map(k => <option key={k.id} value={k.id}>{x(k.name)} ({k.unit})</option>)}</select></Field>
    {drugs.length > 0 && <div className="notice"><b>{t('foundMeds')}</b><p>{drugs.map(d => x(DRUG[d].name)).join(', ')}. {t('foundMedsWhy')}</p></div>}
    {rows.length > 0 && <label className="tick"><input type="checkbox" checked={sure} onChange={e => setSure(e.target.checked)} />{t('confirm')}</label>}
    {lost && <div className="notice" role="alert"><p className="error">{t('fileLost')}</p>{rows.length > 0 && <button disabled={!ok} onClick={() => store(null)}>{t('noFile')}</button>}</div>}
    <button className="main" disabled={!ok} onClick={() => store()}>{t('save')}</button></>;
}
