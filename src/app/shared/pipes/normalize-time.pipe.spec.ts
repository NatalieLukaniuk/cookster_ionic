import { describe, expect, it } from 'vitest';

import { NormalizeTimePipe } from './normalize-time.pipe';

describe('NormalizeTimePipe', () => {
  const pipe = new NormalizeTimePipe();

  it.each([
    [0, '0хв'],
    [0.5, '0.5хв'],
    [59, '59хв'],
    [60, '1год'],
    [61, '1год 1хв'],
    [180, '3год'],
    [1439, '23год 59хв'],
    [1440, '1дн'],
    [1441, '1дн 0год 1хв'],
    [1500, '1дн 1год'],
    [3001, '2дн 2год 1хв'],
  ] as const)('formats %s minutes as %s', (value, expected) => {
    expect(pipe.transform(value)).toBe(expected);
  });

  it.each([
    ['30', '30хв'],
    ['60', '1год'],
    ['61', '1год 1хв'],
    ['1440', '1дн'],
  ] as const)('preserves runtime support for string input %s', (value, expected) => {
    expect(pipe.transform(value as unknown as number)).toBe(expected);
  });

  it.each([
    [Number.NaN, 'NaNдн'],
    [Number.POSITIVE_INFINITY, 'Infinityдн'],
    [-1, '-1хв'],
    [61.5, '1год 1.5хв'],
    [null, 'nullхв'],
    [undefined, 'NaNдн'],
  ] as const)('preserves current handling for invalid or exceptional input %s', (value, expected) => {
    expect(pipe.transform(value as unknown as number)).toBe(expected);
  });
});
