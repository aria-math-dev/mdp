/**
 * Medicines a pharmacist or doctor has checked, line by line, on the review sheet.
 * Add one only after a real person signed for it: `metformin: { by: 'pharmacist', on: '2027-01-15' }`.
 * Everything else says "not reviewed" in the app.
 */
export interface Review { by: 'pharmacist' | 'doctor'; /** ISO date */ on: string }
export const REVIEWED: Record<string, Review> = {};

/** The ten to have checked first: the sample family's, and the ones shown when the app is presented. */
export const FIRST_TEN = ['metformin', 'telmisartan', 'clopidogrel', 'levothyroxine', 'ibuprofen', 'amoxicillin', 'paracetamol', 'amlodipine', 'atorvastatin', 'isoniazid'];
