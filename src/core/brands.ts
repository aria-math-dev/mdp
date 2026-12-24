/**
 * More Indian brands. Each was looked up on Indian pharmacy listings (1mg, Apollo, PharmEasy, Netmeds) in December 2026
 * and is sold as this one medicine alone. Compare with a real strip before relying on it; no pharmacist has checked these.
 * Left out on purpose: Zita, which is teneligliptin and not sitagliptin.
 */
export const BRANDS: Record<string, string[]> = {
  atorvastatin: ['tonact', 'aztor'], rosuvastatin: ['rozavel'], losartan: ['losar', 'repace'], telmisartan: ['tazloc'], amlodipine: ['amlopres'],
  montelukast: ['montair'], pantoprazole: ['pantodac'], levothyroxine: ['thyrox', 'lethyrox'], clopidogrel: ['clopitab'], metoprolol: ['met xl'],
  atenolol: ['aten'], bisoprolol: ['corbis'], dapagliflozin: ['oxra'], empagliflozin: ['gibtulio'], fluconazole: ['zocon'], cefixime: ['mahacef'],
  ondansetron: ['ondem'], clonazepam: ['lonazep'], levetiracetam: ['levera'], pregabalin: ['maxgalin'], tamsulosin: ['veltam'],
};

/** Brands whose plain name already means two medicines, while this app lists them under one. */
const TWO = ['combiflam', 'augmentin', 'ultracet'];
/** Words after a name that say how it is made or its salt, not that something was added. */
const PLAIN = new Set(('mg mcg g gm ml iu unit units tab tabs tablet tablets cap caps capsule capsules syrup drops injection gel cream inhaler spray suspension strip od bd sr xr er cr mr md dt la ' +
  'ip bp usp sodium potassium calcium hydrochloride hcl besylate besilate maleate succinate tartrate fumarate bisulfate bisulphate mesylate phosphate sulphate sulfate magnesium mononitrate dinitrate medoxomil trihydrate').split(' '));

/** "Telma" is one medicine; "Telma-AM" is two. True when the name, after the part that was recognised, says more than strength or form. */
export function maybeTwo(typed: string, names: readonly string[]) {
  const s = typed.trim().toLowerCase(), known = names.filter(n => s.startsWith(n)).sort((a, b) => b.length - a.length)[0];
  if (!known) return false;
  return TWO.includes(known) || s.slice(known.length).split(/[^a-z]+/).some(w => w && !PLAIN.has(w));
}
