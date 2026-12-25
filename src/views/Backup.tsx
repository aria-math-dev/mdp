import { useState } from 'react';
import { DEMO_PAGE, save, useApp, useT } from '../ctx';
import { backupState, setBackup, wantsBackup } from '../core/backup';
import { addDays, today } from '../core/dates';
import { Vault } from '../core/vault';
import { mayForget } from '../core/device';

export function useBackup() {
  const { vault } = useApp(), [state, set] = useState(backupState);
  const put = (s: typeof state) => { setBackup(s); set(s); };
  return { state, /** After a new passphrase the old file no longer matches. */ stale: () => put({}), later: () => put({ ...state, later: addDays(today(), 7) }),
    make: async () => { await vault.settled(); save(`vitalis-${today()}.vitalis`, await Vault.exportBackup(), 'application/json'); put({ saved: today() }); } };
}

export const isSample = () => { try { return localStorage.getItem('vitalis-sample') === '1'; } catch { return false; } };

/** The made-up family needs no backup, so it is never asked. */
export function BackupNudge() {
  const { data, vault } = useApp(), { t } = useT(), { state, later, make } = useBackup();
  if (DEMO_PAGE || vault.temporary || isSample()) return null;
  const some = data.reports.length + data.meds.length + Object.keys(data.vax).length > 0, day = today();
  // On an iPhone's browser the records may be cleared, so the way out is offered until it is taken.
  if (mayForget()) return some && !(state.later && day < state.later) ? <div className="notice ask"><b>{t('iosAsk')}</b><p>{t('iosWhy')}</p><p>{t('iosMove')}</p><div className="row"><button className="main" onClick={make}>{t('backup')}</button><button className="plain" onClick={later}>{t('laterWeek')}</button></div></div> : null;
  if (!wantsBackup(state, some)) return null;
  return <div className="notice ask"><b>{t('backupNow')}</b><p>{t('backupKeep')}</p><div className="row"><button className="main" onClick={make}>{t('backup')}</button><button className="plain" onClick={later}>{t('laterWeek')}</button></div></div>;
}
