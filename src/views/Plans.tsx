import { Head, Icon, useT } from '../ctx';
import type { Key } from '../i18n';
import { Glow } from './Glow';

/** Prices are a first guess, and nothing can be bought. Whatever keeps someone safe belongs in the first list, for good. */
const PLANS: { name: Key; price: Key; what: Key[]; state: Key; now?: true }[] = [
  { name: 'planFamily', price: 'priceFree', what: ['planA1', 'planA2', 'planA3', 'planA4', 'planA5'], state: 'planNow', now: true },
  { name: 'planPlus', price: 'price99', what: ['planB0', 'planB1', 'planB2', 'planB3'], state: 'planLater' },
  { name: 'planLab', price: 'price499', what: ['planC1', 'planC2'], state: 'planLater' },
];
export function PlanCards() {
  const { t } = useT();
  return <><Glow className="offers glow">{PLANS.map(p => <li key={p.name} className={p.now ? 'now-plan' : ''}><h3>{t(p.name)}</h3><p className="cost"><b>{t(p.price)}</b>{!p.now && ` ${t('perMonth')}`}</p>
    <ul>{p.what.map(k => <li key={k}><Icon n="check" />{t(k)}</li>)}</ul><p className="when">{t(p.state)}</p></li>)}</Glow><p className="fineprint">{t('planNote')}</p></>;
}
export const Plans = ({ back }: { back: () => void }) => { const { t } = useT(); return <><Head title={t('plans')} sub={t('plansWhy')} back={back} /><PlanCards /></>; };
