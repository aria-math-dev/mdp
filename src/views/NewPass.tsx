import { useState } from 'react';
import { Field, useT } from '../ctx';
import { grade } from '../core/strength';
import { suggest } from '../core/words';

/** Choosing a passphrase, for the first time or instead of an old one: how strong it is, and a good one on request. */
export function NewPass({ id, label, pass, again, setPass, setAgain }: { id: string; label: string; pass: string; again: string; setPass: (v: string) => void; setAgain: (v: string) => void }) {
  const { t } = useT(), [show, setShow] = useState(false), [idea, setIdea] = useState('');
  const g = pass ? grade(pass) : null;
  const offer = () => { const s = suggest(); setIdea(s); setPass(s); setAgain(''); setShow(true); };
  return <><Field label={label}><input id={id} type={show ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby={`${id}-how`} value={pass} onChange={e => { setPass(e.target.value); setIdea(''); }} /></Field>
    <div className={`grade ${g ?? ''}`} id={`${id}-how`} role="status"><span aria-hidden="true"><i /><i /><i /></span><p>{g ? <><b>{t(g === 'weak' ? 'gradeWeak' : g === 'fair' ? 'gradeFair' : 'gradeStrong')}</b> {g === 'weak' && t('gradeHint')}{idea && t('ideaWrite')}</> : t('gradeHint')}</p></div>
    <div className="row"><button type="button" onClick={offer}>{t('idea')}</button><label className="tick"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />{t('showPass')}</label></div>
    <Field label={t('pass2')}><input id={`${id}2`} type={show ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={again} onChange={e => setAgain(e.target.value)} /></Field></>;
}
