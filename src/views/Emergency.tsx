import { useMemo } from 'react';
import { DEMO_PAGE, Head, useApp, useT } from '../ctx';
import { card, payload, qr } from '../core/emergency';
import { ageYears } from '../core/dates';

export const Emergency = () => { const { t } = useT(); return <><Head title={t('sos')} sub={t('sosWhy')} /><EmergencyCard /></>; };

export function EmergencyCard() {
  const { data, person, go } = useApp(), { t } = useT();
  const c = card(person, data.meds), text = payload(person, data.meds);
  const code = useMemo(() => { try { const m = qr(text); return { n: m.length, d: m.flatMap((r, y) => r.map((on, x) => on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('') }; } catch { return null; } }, [text]);
  return <>
    <div className="card" lang="en">
      <div className="card-top"><b>Medical emergency card</b><span>{person.name}, {ageYears(person.dob)} y, {person.sex}</span></div>
      {code && <svg viewBox={`0 0 ${code.n + 8} ${code.n + 8}`} role="img" aria-label="QR code with the details on this card" shapeRendering="crispEdges"><rect width="100%" height="100%" fill="#fff" /><path d={code.d} fill="#000" /></svg>}
      <dl><div className="big"><dt>Blood group</dt><dd>{c.blood}</dd></div><div><dt>Allergies</dt><dd>{c.allergies}</dd></div><div><dt>Conditions</dt><dd>{c.conditions}</dd></div><div><dt>Medicines</dt><dd>{c.meds}</dd></div><div><dt>Call</dt><dd>{c.contact}</dd></div></dl>
    </div>
    <div className="row">{!DEMO_PAGE && <button className="main" onClick={() => print()}>{t('print')}</button>}<button onClick={() => go('edit-person')}>{t('fixCard')}</button><a className="button danger" href="tel:112">{t('call112')}</a></div></>;
}
