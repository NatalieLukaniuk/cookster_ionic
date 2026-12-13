import { describe, expect, it } from 'vitest';

import { areArraysEqual, areObjectsEqual } from './comparison';

describe('areObjectsEqual', () => {
  it.each([
    [1, 1],
    ['recipe', 'recipe'],
    [true, true],
    [null, null],
    [{ recipe: { id: 1 }, tags: ['a', 'b'] }, { recipe: { id: 1 }, tags: ['a', 'b'] }],
  ])('recognizes structurally equal values', (first, second) => {
    expect(areObjectsEqual(first, second)).toBe(true);
  });

  it.each([
    [1, '1'],
    [null, undefined],
    [{ value: 1 }, { value: 2 }],
    [{ left: 1, right: 2 }, { right: 2, left: 1 }],
    [[1, 2], [2, 1]],
  ])('distinguishes current JSON representations', (first, second) => {
    expect(areObjectsEqual(first, second)).toBe(false);
  });

  it('does not mutate either input', () => {
    const first = { nested: { values: [3, 1, 2] } };
    const second = { nested: { values: [3, 1, 2] } };
    const firstBefore = structuredClone(first);
    const secondBefore = structuredClone(second);

    areObjectsEqual(first, second);

    expect(first).toEqual(firstBefore);
    expect(second).toEqual(secondBefore);
  });
});

describe('areArraysEqual', () => {
  it('compares primitive values in order', () => {
    expect(areArraysEqual([1, 'recipe', false], [1, 'recipe', false])).toBe(true);
    expect(areArraysEqual([1, 2], [2, 1])).toBe(false);
  });

  it('uses reference equality for nested values', () => {
    const shared = { id: 1 };

    expect(areArraysEqual([shared], [shared])).toBe(true);
    expect(areArraysEqual([{ id: 1 }], [{ id: 1 }])).toBe(false);
  });

  it('treats duplicate entries and array length as meaningful', () => {
    expect(areArraysEqual([1, 1, 2], [1, 1, 2])).toBe(true);
    expect(areArraysEqual([1, 2, 2], [1, 2])).toBe(false);
    expect(areArraysEqual([1, 2, 2], [1, 2, 3])).toBe(false);
  });

  it('does not mutate either array', () => {
    const first = [3, 1, 2];
    const second = [3, 1, 2];

    areArraysEqual(first, second);

    expect(first).toEqual([3, 1, 2]);
    expect(second).toEqual([3, 1, 2]);
  });
});
