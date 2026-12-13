import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCalendarDatabaseItemFixture, createCalendarItemFixture, createRecipeFixture } from 'src/testing/mocks';
import {
  MINUTES_IN_DAY,
  MS_IN_MINUTE,
  convertMsToDays,
  convertMsToHours,
  convertMsToMinutes,
  getCurrentDayRecipies,
  getFormattedName,
  getIsNewer,
  getLastPreparedDate,
  getRecipyPrepStart,
  getRecipyTimeOfPrepInMinutes,
  getTwoDigitValue,
  iSameDay,
  isDateAfter,
  isDateBefore,
  isLessThanCertainDays,
  newDateIgnoreimezone,
  sortCommentsByDate,
  sortDate,
  sortRecipiesByDate,
  transformDate,
  transfromMomentToDate,
} from './calendar.utils';

describe('calendar date formatting and parsing', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('formats local date parts with the existing DDMMYYYY behavior', () => {
    expect(transformDate(new Date(2026, 0, 5, 23, 59))).toBe('05012026');
    expect(transformDate(new Date(2026, 10, 17, 0, 0))).toBe('17112026');
    expect(getTwoDigitValue('3')).toBe('03');
    expect(getTwoDigitValue('12')).toBe('12');
  });

  it('parses DDMMYYYY through the current moment semantics', () => {
    const parsed = getFormattedName('17112026');

    expect(transfromMomentToDate('17112026')).toBe('2026-11-17');
    expect(new Date(parsed).getFullYear()).toBe(2026);
    expect(new Date(parsed).getMonth()).toBe(10);
    expect(new Date(parsed).getDate()).toBe(17);
  });

  it('preserves moment invalid-date output for malformed dates', () => {
    expect(getFormattedName('not-a-date')).toBe('Invalid date');
    expect(transfromMomentToDate('not-a-date')).toBe('Invalid date');
  });

  it('preserves local fields while rebuilding as a UTC instant', () => {
    const source = '2026-04-08T19:30:45.123';
    const parsed = new Date(source);

    expect(newDateIgnoreimezone(source).getTime()).toBe(
      Date.UTC(
        parsed.getFullYear(),
        parsed.getMonth(),
        parsed.getDate(),
        parsed.getHours(),
        parsed.getMinutes(),
        parsed.getSeconds(),
        parsed.getMilliseconds(),
      ),
    );
  });
});

describe('calendar comparisons at day boundaries', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('treats any two times on the same local day as equal for day comparisons', () => {
    const startOfDay = new Date(2026, 0, 15, 0, 0, 0, 0);
    const endOfDay = new Date(2026, 0, 15, 23, 59, 59, 999);

    expect(iSameDay(startOfDay, endOfDay)).toBe(true);
    expect(isDateBefore(startOfDay, endOfDay)).toBe(false);
    expect(isDateAfter(endOfDay, startOfDay)).toBe(false);
  });

  it('distinguishes midnight-adjacent dates on different local days', () => {
    const beforeMidnight = new Date(2026, 0, 15, 23, 59, 59, 999);
    const afterMidnight = new Date(2026, 0, 16, 0, 0, 0, 0);

    expect(isDateBefore(beforeMidnight, afterMidnight)).toBe(true);
    expect(isDateAfter(afterMidnight, beforeMidnight)).toBe(true);
    expect(isDateBefore(afterMidnight, beforeMidnight)).toBe(false);
    expect(isDateAfter(beforeMidnight, afterMidnight)).toBe(false);
  });

  it('reports exact instant ordering independently of day equality', () => {
    const earlier = new Date(2026, 0, 15, 10, 0, 0, 100);
    const later = new Date(2026, 0, 15, 10, 0, 0, 101);

    expect(getIsNewer(later, earlier)).toBe(true);
    expect(getIsNewer(earlier, later)).toBe(false);
    expect(getIsNewer(earlier, new Date(earlier))).toBe(false);
  });

  it('uses the frozen clock for relative day checks', () => {
    expect(isLessThanCertainDays(new Date(2025, 11, 27, 12), 20)).toBe(true);
    expect(isLessThanCertainDays(new Date(2025, 11, 26, 12), 20)).toBe(false);
    expect(isLessThanCertainDays(new Date(2025, 11, 26, 12, 0, 1), 20)).toBe(true);
  });
});

describe('calendar duration and scheduling helpers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('converts milliseconds into clock units', () => {
    expect(MS_IN_MINUTE).toBe(60_000);
    expect(MINUTES_IN_DAY).toBe(1_440);
    expect(convertMsToMinutes(90_000)).toBe(1.5);
    expect(convertMsToHours(5_400_000)).toBe(1.5);
    expect(convertMsToDays(129_600_000)).toBe(1.5);
  });

  it('adds active and passive step durations without mutating the recipe', () => {
    const recipe = createRecipeFixture({
      steps: [
        { description: 'Mix', timeActive: 10, timePassive: 20 },
        { description: 'Bake', timeActive: 5, timePassive: 30 },
      ],
    });
    const before = structuredClone(recipe);

    expect(getRecipyTimeOfPrepInMinutes(recipe)).toBe(65);
    expect(recipe).toEqual(before);
  });

  it('calculates preparation start from the end time', () => {
    const recipe = createRecipeFixture({
      steps: [{ description: 'Prepare', timeActive: 30, timePassive: 15 }],
    });
    const endTime = new Date(2026, 0, 15, 12, 0);

    expect(getRecipyPrepStart(recipe, endTime)).toEqual(new Date(2026, 0, 15, 11, 15));
  });

  it('returns the latest matching planned date using day-level comparison', () => {
    const early = createCalendarDatabaseItemFixture({
      recipyId: 'recipe-1',
      endTime: new Date(2026, 0, 10, 8),
    });
    const later = createCalendarDatabaseItemFixture({
      recipyId: 'recipe-1',
      endTime: new Date(2026, 0, 12, 18),
    });
    const sameDayLaterTime = createCalendarDatabaseItemFixture({
      recipyId: 'recipe-1',
      endTime: new Date(2026, 0, 12, 20),
    });
    const unrelated = createCalendarDatabaseItemFixture({
      recipyId: 'recipe-2',
      endTime: new Date(2026, 0, 20, 8),
    });

    expect(getLastPreparedDate('recipe-1', [later, early, sameDayLaterTime, unrelated])).toEqual(
      new Date(2026, 0, 12, 18),
    );
    expect(getLastPreparedDate('missing', [early, later])).toBeNull();
  });

  it('combines planned entries with full recipe data for the selected day', () => {
    const recipe = createRecipeFixture({
      id: 'recipe-1',
      steps: [{ description: 'Prepare', timeActive: 20, timePassive: 0 }],
    });
    const planned = createCalendarDatabaseItemFixture({
      recipyId: recipe.id,
      endTime: new Date(2026, 0, 15, 12),
    });

    const result = getCurrentDayRecipies([planned], planned.endTime.toDateString(), [recipe]);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: recipe.id, recipyId: recipe.id, entryId: planned.entryId });
    expect(result[0].prepStart).toEqual(new Date(2026, 0, 15, 11, 40));
  });

  it('falls back to the first recipe when planned recipe data is missing', () => {
    const fallback = createRecipeFixture({ id: 'fallback' });
    const planned = createCalendarDatabaseItemFixture({
      recipyId: 'missing',
      endTime: new Date(2026, 0, 15, 12),
    });

    expect(getCurrentDayRecipies([planned], planned.endTime.toDateString(), [fallback])[0]).toMatchObject({
      id: 'fallback',
      recipyId: 'missing',
    });
  });
});

describe('calendar sorting helpers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('orders recipes, comments, and dates by exact timestamp', () => {
    const earlierRecipe = createCalendarItemFixture({ endTime: new Date(2026, 0, 15, 10) });
    const laterRecipe = createCalendarItemFixture({ endTime: new Date(2026, 0, 15, 11) });
    const earlierComment = { comment: 'Earlier', date: new Date(2026, 0, 15, 10), isReminder: false };
    const laterComment = { comment: 'Later', date: new Date(2026, 0, 15, 11), isReminder: false };

    expect(sortRecipiesByDate(earlierRecipe, laterRecipe)).toBe(-1);
    expect(sortRecipiesByDate(laterRecipe, earlierRecipe)).toBe(1);
    expect(sortCommentsByDate(earlierComment, laterComment)).toBe(-1);
    expect(sortCommentsByDate(laterComment, earlierComment)).toBe(1);
    expect(sortDate(earlierComment.date, laterComment.date)).toBe(-1);
    expect(sortDate(laterComment.date, earlierComment.date)).toBe(1);
  });

  it('preserves the current -1 result for equal timestamps', () => {
    const date = new Date(2026, 0, 15, 10);
    const recipe = createCalendarItemFixture({ endTime: date });
    const comment = { comment: 'Same', date, isReminder: false };

    expect(sortRecipiesByDate(recipe, { ...recipe, endTime: new Date(date) })).toBe(-1);
    expect(sortCommentsByDate(comment, { ...comment, date: new Date(date) })).toBe(-1);
    expect(sortDate(date, new Date(date))).toBe(-1);
  });
});
