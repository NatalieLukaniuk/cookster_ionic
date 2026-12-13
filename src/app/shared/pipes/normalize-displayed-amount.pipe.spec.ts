import { describe, expect, it } from 'vitest';

import { MeasuringUnit } from 'src/app/models/recipies.models';
import { NormalizeDisplayedAmountPipe } from './normalize-displayed-amount.pipe';

describe('NormalizeDisplayedAmountPipe', () => {
  const pipe = new NormalizeDisplayedAmountPipe();

  it.each([
    [0, MeasuringUnit.gr, '1'],
    [2, MeasuringUnit.gr, '2'],
    [1.5, MeasuringUnit.gr, '2'],
    [1.5, MeasuringUnit.item, '1 &#189;'],
    [1.25, MeasuringUnit.bunch, '1 &#188;'],
    [1.25, MeasuringUnit.cup, '1.25'],
    [1.26, MeasuringUnit.cup, '1.3'],
    [0.001, MeasuringUnit.tableSpoon, '&#188;'],
    [0.001, MeasuringUnit.gr, '1'],
    [0.001, MeasuringUnit.cup, '0'],
  ] as const)('normalizes %s for unit %s as %s', (amount, unit, expected) => {
    expect(pipe.transform(amount, unit)).toBe(expected);
  });

  it('preserves null and undefined coercion for no-decimal units', () => {
    expect(pipe.transform(null as unknown as number, MeasuringUnit.gr)).toBe('1');
    expect(pipe.transform(undefined as unknown as number, MeasuringUnit.gr)).toBe('1');
  });

  it('returns the current default for an unsupported unit', () => {
    expect(pipe.transform(1.5, MeasuringUnit.none)).toBe('0');
  });
});
