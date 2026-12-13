import { describe, expect, it } from 'vitest';

import { isValidNumber } from './utils';

describe('isValidNumber', () => {
  it.each([0, -0, 1, -42, 0.5, Number.MAX_VALUE, Number.MIN_VALUE])(
    'accepts the finite number %s',
    (value) => {
      expect(isValidNumber(value)).toBe(true);
    },
  );

  it.each([
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    '',
    '   ',
    '0',
    '1.5',
    'not-a-number',
    '1px',
    null,
    undefined,
    true,
    false,
    {},
    [],
  ])('rejects non-number or non-finite input %s', (value) => {
    expect(isValidNumber(value)).toBe(false);
  });
});
