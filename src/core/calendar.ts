import type { Med } from './types';
/**
 * Daily alarms for the phone's own calendar, which rings even when this app is closed.
 * Calendars often sync to a cloud, so no medicine or person is named in the file.
 */
/** What the alarms were made from, to notice when they no longer match. */
export const calendarKey = (meds: Med[]) => [...new Set(meds.flatMap(m => m.times.map(t => `${t}|${m.start}|${m.end ?? ''}`)))].sort().join(',');
export function ics(meds: Med[], title: string) {
  const slots = new Map<string, { t: string; start: string; end?: string }>();
  for (const m of meds) for (const t of m.times) slots.set(`${t}|${m.start}|${m.end}`, { t, start: m.start, end: m.end });
  const d = (s: string) => s.replaceAll('-', ''), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const ev = [...slots.values()].map(({ t, start, end }) => ['BEGIN:VEVENT', `UID:${t.replace(':', '')}-${start}-${end ?? 'on'}@vitalis`, `DTSTAMP:${stamp}`,
    `DTSTART:${d(start)}T${t.replace(':', '')}00`, 'DURATION:PT10M', `RRULE:FREQ=DAILY${end ? `;UNTIL=${d(end)}T235959` : ''}`,
    `SUMMARY:${title}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT']);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vitalis//EN', ...ev.flat(), 'END:VCALENDAR', ''].join('\r\n');
}
