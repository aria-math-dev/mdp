import type { L } from './types';

/** `mit`: a study with authors at the Massachusetts Institute of Technology. */
export interface Study { found: 'helps' | 'harms' | 'limits'; say: L; where: string; url: string; mit?: true }
const pm = (id: number) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
export const s = (found: Study['found'], where: string, at: number | string, say: L, mit?: true): Study => ({ found, say, where, url: typeof at === 'number' ? pm(at) : at, mit });
