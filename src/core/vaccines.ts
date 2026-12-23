/** India's National Immunization Schedule for infants, children and adolescents (MoHFW). */
import { addDays, addMonths, today } from './dates';
import type { L, Profile } from './types';

export interface Vaccine { id: string; name: string; /** due from birth */ at: { d?: number; m?: number }; until: { d?: number; m?: number }; group: number; protects: L; note?: 'endemic' | 'campaign' }
export const GROUPS: L[] = [
  ['At birth', 'जन्म पर', 'பிறந்தவுடன்'], ['6 weeks', '6 हफ्ते', '6 வாரம்'], ['10 weeks', '10 हफ्ते', '10 வாரம்'], ['14 weeks', '14 हफ्ते', '14 வாரம்'],
  ['9-12 months', '9-12 महीने', '9-12 மாதம்'], ['16-24 months', '16-24 महीने', '16-24 மாதம்'], ['5-6 years', '5-6 साल', '5-6 வயது'],
  ['10 years', '10 साल', '10 வயது'], ['14 years', '14 साल', '14 வயது'], ['16 years', '16 साल', '16 வயது'],
];
const polio: L = ['Polio', 'पोलियो', 'போலியோ'], rota: L = ['Severe diarrhoea', 'गंभीर दस्त', 'கடும் வயிற்றுப்போக்கு'], pcv: L = ['Pneumonia', 'निमोनिया', 'நிமோனியா'];
const penta: L = ['Diphtheria, whooping cough, tetanus, hepatitis B, Hib', 'डिप्थीरिया, काली खाँसी, टिटनेस, हेपेटाइटिस B, Hib', 'டிப்தீரியா, கக்குவான், டெட்டனஸ், ஹெபடைடிஸ் B, Hib'];
const dpt: L = ['Diphtheria, whooping cough, tetanus', 'डिप्थीरिया, काली खाँसी, टिटनेस', 'டிப்தீரியா, கக்குவான், டெட்டனஸ்'];
const mr: L = ['Measles and rubella', 'खसरा और रूबेला', 'தட்டம்மை, ரூபெல்லா'], je: L = ['Japanese encephalitis', 'जापानी इंसेफेलाइटिस', 'ஜப்பானிய மூளைக்காய்ச்சல்'], td: L = ['Tetanus and diphtheria', 'टिटनेस और डिप्थीरिया', 'டெட்டனஸ், டிப்தீரியா'];
const at = (group: number, a: Vaccine['at'], u: Vaccine['until'], list: [string, string, L, Vaccine['note']?][]) =>
  list.map(([id, name, protects, note]): Vaccine => ({ id, name, protects, note, at: a, until: u, group }));

export const VACCINES: Vaccine[] = [
  ...at(0, { d: 0 }, { d: 1 }, [['bcg', 'BCG', ['Tuberculosis', 'टीबी', 'காசநோய்']], ['hepb0', 'Hepatitis B, birth dose', ['Hepatitis B', 'हेपेटाइटिस B', 'ஹெபடைடிஸ் B']], ['opv0', 'OPV-0', polio]]),
  ...at(1, { d: 42 }, { d: 69 }, [['opv1', 'OPV-1', polio], ['penta1', 'Pentavalent-1', penta], ['rota1', 'Rotavirus-1', rota], ['ipv1', 'fIPV-1', polio], ['pcv1', 'PCV-1', pcv]]),
  ...at(2, { d: 70 }, { d: 97 }, [['opv2', 'OPV-2', polio], ['penta2', 'Pentavalent-2', penta], ['rota2', 'Rotavirus-2', rota]]),
  ...at(3, { d: 98 }, { d: 125 }, [['opv3', 'OPV-3', polio], ['penta3', 'Pentavalent-3', penta], ['rota3', 'Rotavirus-3', rota], ['ipv2', 'fIPV-2', polio], ['pcv2', 'PCV-2', pcv]]),
  ...at(4, { m: 9 }, { m: 12 }, [['mr1', 'MR-1', mr], ['pcvb', 'PCV booster', pcv], ['ipv3', 'fIPV-3', polio], ['je1', 'JE-1', je, 'endemic']]),
  ...at(5, { m: 16 }, { m: 24 }, [['mr2', 'MR-2', mr], ['dptb1', 'DPT booster-1', dpt], ['opvb', 'OPV booster', polio], ['je2', 'JE-2', je, 'endemic']]),
  ...at(6, { m: 60 }, { m: 83 }, [['dptb2', 'DPT booster-2', dpt]]),
  ...at(7, { m: 120 }, { m: 131 }, [['td10', 'Td', td]]),
  ...at(8, { m: 168 }, { m: 179 }, [['hpv', 'HPV', ['Cervical cancer', 'गर्भाशय ग्रीवा का कैंसर', 'கருப்பை வாய்ப் புற்றுநோய்'], 'campaign']]),
  ...at(9, { m: 192 }, { m: 203 }, [['td16', 'Td', td]]),
];
export type VaxState = 'done' | 'overdue' | 'due' | 'later';
export interface VaxRow { v: Vaccine; from: string; to: string; state: VaxState; given?: string }

const plus = (dob: string, x: Vaccine['at']) => x.m != null ? addMonths(dob, x.m) : addDays(dob, x.d!);
export function schedule(p: Profile, vax: Record<string, string>, on = today()): VaxRow[] {
  return VACCINES.filter(v => v.id !== 'hpv' || p.sex === 'F').map(v => {
    const from = plus(p.dob, v.at), to = plus(p.dob, v.until), given = vax[`${p.id}|${v.id}`];
    return { v, from, to, given, state: given ? 'done' : on > to ? 'overdue' : on >= from ? 'due' : 'later' };
  });
}
