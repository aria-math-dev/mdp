import { describe, expect, it } from 'vitest';
import { extractResults } from '../src/core/extract';

const read = (line: string) => extractResults(line)[0];

describe('a result of 1.73', () => {
  it('is read, though eGFR units hold the same number', () => {
    expect(read('Serum Creatinine 1.73 mg/dL 0.6 - 1.2')).toMatchObject({ test: 'creat', value: 1.73 });
    expect(read('TSH 1.73 mIU/L 0.40 - 4.00')).toMatchObject({ test: 'tsh', value: 1.73 });
  });
  it('still skips the unit', () => {
    expect(read('eGFR 50 mL/min/1.73m² >= 60')).toMatchObject({ test: 'egfr', value: 50 });
    expect(read('eGFR (mL/min per 1.73 sq m) 82')).toMatchObject({ test: 'egfr', value: 82 });
  });
});

describe('HbA1c in mmol/mol', () => {
  it('is turned into percent and marked to be checked', () =>
    expect(read('HbA1c 48 mmol/mol 20 - 38')).toMatchObject({ value: 6.5, refLo: 4, refHi: 5.6, unsure: true }));
  it('leaves percent alone', () => expect(read('HbA1c 6.5 % 4.0 - 5.6')).toMatchObject({ value: 6.5, unsure: false }));
});

describe('a long count', () => {
  it('keeps every digit', () => {
    expect(read('Platelet Count 190022 cells/cumm 150000 - 410000')).toMatchObject({ value: 190022 });
    expect(read('Platelet Count 190.022 10^3/uL 150 - 410')).toMatchObject({ value: 190022 });
  });
});
