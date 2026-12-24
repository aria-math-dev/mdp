import { addDays, today } from './dates';

/** Only dates are kept here, outside the vault: when a backup was last saved, and whether anything was added since. */
export interface Saved { saved?: string; later?: string; changed?: boolean }
const KEY = 'vitalis-backup';
export const backupState = (): Saved => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };
export const setBackup = (s: Saved | null) => { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* private window */ } };
export const noteChange = () => { const s = backupState(); if (s.saved && !s.changed) setBackup({ ...s, changed: true }); };

/** Never saved: ask as soon as there is something to lose. Saved before: ask a month later, if anything was added. */
export function wantsBackup(s: Saved, hasRecords: boolean, day = today()) {
  if (!hasRecords || (s.later && day < s.later)) return false;
  return !s.saved || (!!s.changed && addDays(s.saved, 30) <= day);
}
