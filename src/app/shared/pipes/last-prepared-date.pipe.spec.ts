import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { freezeClockAt } from 'src/testing/mocks';
import { LastPreparedDatePipe } from './last-prepared-date.pipe';

describe('LastPreparedDatePipe', () => {
  let pipe: LastPreparedDatePipe;
  let restoreClock: () => void;

  beforeEach(() => {
    restoreClock = freezeClockAt('2024-03-01T12:00:00.000Z');
    pipe = new LastPreparedDatePipe();
  });

  afterEach(() => restoreClock());

  it.each([
    [undefined, 'NaN тижні тому'],
    [null, 'NaN тижні тому'],
    [new Date(Number.NaN), 'NaN тижні тому'],
  ])('preserves current missing or invalid-date output for %s', (value, expected) => {
    expect(pipe.transform(value as unknown as Date)).toBe(expected);
  });

  it('formats today and tomorrow using the current calendar-date comparison', () => {
    expect(pipe.transform(new Date('2024-03-01T08:00:00.000Z'))).toBe('заплановано на сьогодні');
    expect(pipe.transform(new Date('2024-03-02T12:00:00.000Z'))).toBe('заплановано на післязавтра');
  });

  it.each([
    ['2024-02-29T12:00:00.000Z', 'вчора'],
    ['2024-02-28T12:00:00.000Z', '2 дні тому'],
    ['2024-02-25T12:00:00.000Z', '5 днів тому'],
    ['2024-02-16T12:00:00.000Z', '2 тижні тому'],
    ['2024-03-03T12:00:00.000Z', 'заплановано через 2 дні'],
  ] as const)('preserves the legacy relative label for %s', (value, expected) => {
    expect(pipe.transform(new Date(value))).toBe(expected);
  });

  it('crosses leap-day, month, and year boundaries with current day counts', () => {
    expect(pipe.transform(new Date('2024-02-29T12:00:00.000Z'))).toBe('вчора');

    restoreClock();
    restoreClock = freezeClockAt('2025-01-01T12:00:00.000Z');
    expect(pipe.transform(new Date('2024-12-31T12:00:00.000Z'))).toBe('вчора');
  });
});
