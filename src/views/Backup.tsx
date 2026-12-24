import { useState } from 'react';
import { DEMO_PAGE, save, useApp, useT } from '../ctx';
import { backupState, setBackup, wantsBackup } from '../core/backup';
import { addDays, today } from '../core/dates';
import { Vault } from '../core/vault';

export function useBackup() {
  const { vault } = useApp(), [state, set] = useState(backupState);
  const put = (s: typeof state) => { setBackup(s); set(s); };
  return { state, later: () => put({ ...state, later: addDays(today(), 7) }),
    make: async () => { await vault.settled(); save(`vitalis-${today()}.vitalis`, await Vault.exportBackup(), 'application/json'); put({ saved: today() }); } };
}

/** The made-up family needs no backup, so it is never asked. */
export function BackupNudge() {
  const { data, vault } = useApp(), { t } = useT(), { state, later, make } = useBackup();
  const sample = (() => { try { return localStorage.getItem('vitalis-sample') === '1'; } catch { return false; } })();
  if (DEMO_PAGE || vault.temporary || sample || !wantsBackup(state, data.reports.length + data.meds.length + Object.keys(data.vax).length > 0)) return null;
  return <div className="notice ask"><b>{t('backupNow')}</b><p>{t('backupKeep')}</p><div className="row"><button className="main" onClick={make}>{t('backup')}</button><button className="plain" onClick={later}>{t('laterWeek')}</button></div></div>;
}
