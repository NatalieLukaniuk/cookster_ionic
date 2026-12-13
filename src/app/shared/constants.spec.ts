import { describe, expect, it } from 'vitest';

import {
  AVERAGE_PORTION,
  INPUT_DEBOUNCE_TIME,
  SEPARATOR,
  SIDEBAR_EXPANDED_WIDTH,
  areSetsEqual,
} from './constants';

describe('shared constants', () => {
  it('preserves portion, separator, debounce, and width values', () => {
    expect(AVERAGE_PORTION).toBe(250);
    expect(SEPARATOR).toBe('/');
    expect(INPUT_DEBOUNCE_TIME).toBe(700);
    expect(SIDEBAR_EXPANDED_WIDTH).toBe(981);
  });
});

describe('areSetsEqual', () => {
  it('treats insertion order as irrelevant', () => {
    expect(areSetsEqual(new Set(['a', 'b']), new Set(['b', 'a']))).toBe(true);
    expect(areSetsEqual(new Set([1, 2, 3]), new Set([3, 1, 2]))).toBe(true);
  });

  it('normalizes duplicate values through Set semantics', () => {
    const first = new Set([1, 1, 2]);
    const second = new Set([2, 1, 2]);

    expect(areSetsEqual(first, second)).toBe(true);
  });

  it('rejects missing and additional values', () => {
    expect(areSetsEqual(new Set([1, 2]), new Set([1, 3]))).toBe(false);
    expect(areSetsEqual(new Set([1]), new Set([1, 2]))).toBe(false);
  });

  it('uses Set identity semantics for object values', () => {
    const shared = { id: 1 };

    expect(areSetsEqual(new Set([shared]), new Set([shared]))).toBe(true);
    expect(areSetsEqual(new Set([{ id: 1 }]), new Set([{ id: 1 }]))).toBe(false);
  });
});
