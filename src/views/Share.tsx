import { LIMIT } from '../core/limits';
import { useState } from 'react';
import { Field, save, useApp, useT } from '../ctx';
import { join, pack, unpack } from '../core/share';
import { newCode, openParcel, sealParcel } from '../core/vault';

const NAME = 'vitalis-family.txt';

/** One person's records out of this phone, as a locked file and a code that travel separately. */
export function SendPerson() {
  const { data, person } = useApp(), { t } = useT();
  const [ready, setReady] = useState<{ code: string; text: string } | null>(null), [busy, setBusy] = useState(false);
  const make = async () => { setBusy(true); const code = newCode(); setReady({ code, text: await sealParcel(pack(data, person.id), code) }); setBusy(false); };
  const send = async () => {
    const file = new File([ready!.text], NAME, { type: 'text/plain' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    save(NAME, ready!.text, 'text/plain');
  };
  return <section className="block" id="send"><h2>{t('shareTitle')}</h2><p>{t('shareWhy')}</p>
    {!ready ? <button disabled={busy} onClick={make}>{t('shareMake')}: {person.name}</button>
      : <><p>{t('shareCode')}</p><output className="code">{ready.code}</output><p>{t('shareSay')}</p><button className="main" onClick={send}>{t('shareSend')}</button></>}</section>;
}

/** Records sent by a relative. */
export function ReceivePerson() {
  const { data, update, pick, go } = useApp(), { t } = useT();
  const [file, setFile] = useState<File | null>(null), [code, setCode] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState<'getBad' | 'getFull' | 'tooBig' | null>(null);
  const add = async () => {
    if (file!.size > LIMIT.parcel) return setError('tooBig');
    setBusy(true); setError(null);
    try {
      const a = unpack(await openParcel(await file!.text(), code));
      if (!join(data, a)) setError('getFull');
      else { update(d => join(d, a) ?? d); pick(a.profile.id); go('home'); return; }
    } catch { setError('getBad'); }
    setBusy(false);
  };
  return <section className="block" id="receive"><h2>{t('getTitle')}</h2><p>{t('getWhy')}</p>
    <input type="file" accept=".txt,text/plain" aria-label={t('getTitle')} onChange={e => setFile(e.target.files?.[0] ?? null)} />
    <Field label={t('getCode')}><input id="share-code" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={e => setCode(e.target.value)} /></Field>
    {error && <p className="error" role="alert">{t(error)}</p>}
    <button type="button" disabled={busy || !file || !code.trim()} onClick={add}>{t('getAdd')}</button></section>;
}
