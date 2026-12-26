// A file far larger than any real one would only freeze the phone, so it is refused before it is opened.
const MB = 1024 * 1024;
export const LIMIT = { report: 25 * MB, text: 2 * MB, parcel: 5 * MB, backup: 400 * MB, paste: 200_000 };
type Sized = { size: number; type: string };
export const bigReport = (f: Sized) => f.size > (f.type.startsWith('text/') ? LIMIT.text : LIMIT.report);
/** At least half the numbers on the page are doubtful. Handwriting reads like this, and so does a very poor photo. */
export const hardPage = (rows: { unsure: boolean; line: string }[]) => { const read = rows.filter(r => r.line); return read.length > 0 && read.filter(r => r.unsure).length * 2 >= read.length; };
