import { TestBed } from '@angular/core/testing';
import moment from 'moment';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { UserDataService } from 'src/app/services/user-data.service';
import { RecipiesService } from 'src/app/services/recipies.service';
import {
  createCalendarDatabaseItemFixture,
  createRecipeFixture,
  createRecipiesServiceMock,
  createUserDataServiceMock,
  createUserFixture,
  freezeClockAt,
} from 'src/testing/mocks';
import { CalendarReworkedService } from './calendar-reworked.service';

describe('CalendarReworkedService date and recipe state', () => {
  let service: CalendarReworkedService;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let recipies: ReturnType<typeof createRecipiesServiceMock>;
  let restoreClock: (() => void) | undefined;

  beforeEach(() => {
    restoreClock = freezeClockAt('2026-01-15T12:00:00.000Z');
    userData = createUserDataServiceMock();
    recipies = createRecipiesServiceMock();
    TestBed.configureTestingModule({
      providers: [
        CalendarReworkedService,
        { provide: UserDataService, useValue: userData },
        { provide: RecipiesService, useValue: recipies },
      ],
    });
    service = TestBed.inject(CalendarReworkedService);
  });

  afterEach(() => {
    restoreClock?.();
    vi.clearAllTimers();
  });

  it('initializes the selected day from a clone of the current time', () => {
    expect(service.getCurrentDay().toISOString()).toBe('2026-01-15T12:00:00.000Z');
    expect(service.getCurrentDay).not.toBe(moment.now);
  });

  it('clones the supplied Moment so later caller mutations do not change selected-day state', () => {
    const selected = moment('2026-02-20T18:30:00.000Z');
    service.setCurrentDay(selected);
    const stored = service.getCurrentDay();

    selected.add(3, 'days');

    expect(stored).not.toBe(selected);
    expect(stored.toISOString()).toBe('2026-02-20T18:30:00.000Z');
    expect(service.getCurrentDay().toISOString()).toBe('2026-02-20T18:30:00.000Z');
  });

  it('rolls across midnight only when the selected day is explicitly changed', () => {
    const beforeMidnight = moment('2026-03-01T23:59:59.000Z');
    service.setCurrentDay(beforeMidnight);
    expect(service.getCurrentDay().format('YYYY-MM-DD')).toBe('2026-03-01');

    vi.setSystemTime(new Date('2026-03-02T00:00:00.000Z'));
    expect(service.getCurrentDay().format('YYYY-MM-DD')).toBe('2026-03-01');

    service.setCurrentDay(beforeMidnight.clone().add(1, 'second'));
    expect(service.getCurrentDay().format('YYYY-MM-DD')).toBe('2026-03-02');
  });

  it('derives the selected-day recipes and prep start from cached planned and recipe signals', () => {
    const recipe = createRecipeFixture({
      id: 'recipe-1',
      name: 'Cached recipe',
      steps: [{ description: 'Prepare', timeActive: 45, timePassive: 15 }],
    });
    const plannedToday = createCalendarDatabaseItemFixture({
      recipyId: recipe.id,
      entryId: 'today',
      endTime: new Date('2026-04-10T18:00:00.000Z'),
      portions: 2,
      amountPerPortion: 300,
    });
    const plannedTomorrow = createCalendarDatabaseItemFixture({
      recipyId: recipe.id,
      entryId: 'tomorrow',
      endTime: new Date('2026-04-11T18:00:00.000Z'),
    });
    recipies.setRecipies([recipe]);
    userData.setCurrentUser(createUserFixture({ plannedRecipies: [plannedToday, plannedTomorrow] }));
    service.setCurrentDay(moment('2026-04-10T08:00:00.000Z'));

    const result = service.currentDayRecipies();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: recipe.id,
      name: 'Cached recipe',
      entryId: 'today',
      portions: 2,
      amountPerPortion: 300,
    });
    expect(result[0]?.endTime).toBe(plannedToday.endTime);
    expect(result[0]?.prepStart?.toISOString()).toBe('2026-04-10T17:00:00.000Z');
  });

  it('updates dependent current-day recipe data as the selected date and cached arrays change', () => {
    const firstRecipe = createRecipeFixture({ id: 'first', name: 'First' });
    const secondRecipe = createRecipeFixture({ id: 'second', name: 'Second' });
    recipies.setRecipies([firstRecipe, secondRecipe]);
    userData.setCurrentUser(createUserFixture({
      plannedRecipies: [
        createCalendarDatabaseItemFixture({ recipyId: 'first', entryId: 'one', endTime: new Date('2026-05-01T12:00:00Z') }),
        createCalendarDatabaseItemFixture({ recipyId: 'second', entryId: 'two', endTime: new Date('2026-05-02T12:00:00Z') }),
      ],
    }));

    service.setCurrentDay(moment('2026-05-01T00:00:00Z'));
    expect(service.currentDayRecipies().map(item => item.id)).toEqual(['first']);

    service.setCurrentDay(moment('2026-05-02T00:00:00Z'));
    expect(service.currentDayRecipies().map(item => item.id)).toEqual(['second']);

    userData.resetCurrentUser();
    expect(service.currentDayRecipies()).toEqual([]);
  });
});
