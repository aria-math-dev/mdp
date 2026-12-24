import { Head, useT } from '../ctx';
import { PRIVACY } from '../core/privacy';

export function Privacy({ back }: { back: () => void }) {
  const { t, x } = useT();
  return <><Head title={t('policy')} sub={t('policyWhy')} back={back} />
    <div className="rules">{PRIVACY.map(s => <section key={s.h[0]}><h2>{x(s.h)}</h2><div>{s.p.map(p => <p key={p[0]}>{x(p)}</p>)}</div></section>)}</div></>;
}
