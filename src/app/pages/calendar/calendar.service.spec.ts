import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  createActivatedRouteMock,
  createCalendarItemFixture,
  createCalendarServiceMock,
  createRouterMock,
} from 'src/testing/mocks';
import { CalendarService, OpenedRecipiesGuardService } from './calendar.service';

describe('CalendarService opened-recipe stack', () => {
  let service: CalendarService;
  let router: ReturnType<typeof createRouterMock>;

  beforeEach(() => {
    router = createRouterMock();
    TestBed.configureTestingModule({
      providers: [
        CalendarService,
        { provide: Router, useValue: router },
      ],
    });
    service = TestBed.inject(CalendarService);
  });

  it('opens recipes in insertion order and exposes a readonly signal', () => {
    const first = createCalendarItemFixture({ entryId: 'first' });
    const second = createCalendarItemFixture({ entryId: 'second', id: 'recipe-2', endTime: new Date('2026-01-02T12:00:00Z') });

    service.openRecipy(first);
    service.openRecipy(second);

    expect(service.getOpenedRecipies()).toEqual([first, second]);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('deduplicates by recipe id plus day-of-month and therefore preserves the current month/year-insensitive identity', () => {
    const first = createCalendarItemFixture({ id: 'same', endTime: new Date('2026-01-10T12:00:00Z') });
    const sameDayDifferentMonth = createCalendarItemFixture({ id: 'same', entryId: 'other', endTime: new Date('2027-02-10T12:00:00Z') });
    const otherDay = createCalendarItemFixture({ id: 'same', entryId: 'day', endTime: new Date('2026-01-11T12:00:00Z') });

    service.openRecipy(first);
    service.openRecipy(sameDayDifferentMonth);
    service.openRecipy(otherDay);

    expect(service.getOpenedRecipies()).toEqual([first, otherDay]);
  });

  it('closes one item by index and keeps the current navigation behavior when other items remain', () => {
    const first = createCalendarItemFixture({ id: 'first', endTime: new Date('2026-02-01T12:00:00Z') });
    const second = createCalendarItemFixture({ id: 'second', endTime: new Date('2026-02-02T12:00:00Z') });
    service.openRecipy(first);
    service.openRecipy(second);

    service.closeRecipy(0);

    expect(service.getOpenedRecipies()).toEqual([second]);
    expect(router.navigate).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['tabs', 'calendar']);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('closes the final item without adding a navigation push and safely closes an empty stack', () => {
    service.closeRecipy(0);
    expect(service.getOpenedRecipies()).toEqual([]);
    expect(router.navigate).not.toHaveBeenCalled();

    service.openRecipy(createCalendarItemFixture());
    service.closeRecipy(0);
    expect(service.getOpenedRecipies()).toEqual([]);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('leaves the stack unchanged for an invalid index but preserves the current non-empty-stack navigation', () => {
    const opened = createCalendarItemFixture();
    service.openRecipy(opened);

    service.closeRecipy(5);

    expect(service.getOpenedRecipies()).toEqual([opened]);
    expect(router.navigate).toHaveBeenCalledTimes(1);
  });

  it('updates every open occurrence matching the legacy id/day identity and leaves unrelated entries alone', () => {
    const firstMatch = createCalendarItemFixture({ id: 'same', entryId: 'first', endTime: new Date('2026-03-10T10:00:00Z') });
    const unrelatedDay = createCalendarItemFixture({ id: 'same', entryId: 'different-day', endTime: new Date('2026-03-11T10:00:00Z') });
    const unrelatedRecipe = createCalendarItemFixture({ id: 'other', entryId: 'different-id', endTime: new Date('2026-03-10T10:00:00Z') });
    const replacement = createCalendarItemFixture({ id: 'same', entryId: 'replacement', endTime: firstMatch.endTime, name: 'Updated' });
    service.openRecipy(firstMatch);
    service.openRecipy(unrelatedDay);
    service.openRecipy(unrelatedRecipe);

    service.updateOpenedRecipies(firstMatch, replacement);

    expect(service.getOpenedRecipies()).toEqual([replacement, unrelatedDay, unrelatedRecipe]);
  });
});

describe('OpenedRecipiesGuardService navigation', () => {
  let guard: OpenedRecipiesGuardService;
  let calendar: ReturnType<typeof createCalendarServiceMock>;
  let router: ReturnType<typeof createRouterMock>;
  let route: ReturnType<typeof createActivatedRouteMock>;

  beforeEach(() => {
    calendar = createCalendarServiceMock();
    router = createRouterMock();
    route = createActivatedRouteMock({}, {
      params: { id: 'recipe-1' },
      queryParams: { returnUrl: '/tabs/calendar' },
    });
    TestBed.configureTestingModule({
      providers: [
        OpenedRecipiesGuardService,
        { provide: CalendarService, useValue: calendar },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route },
      ],
    });
    guard = TestBed.inject(OpenedRecipiesGuardService);
  });

  it('allows the route and performs no navigation while at least one recipe is open', () => {
    calendar.setOpenedRecipies([createCalendarItemFixture()]);

    expect(guard.canActivate()).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(router.createUrlTree).not.toHaveBeenCalled();
  });

  it('rejects an empty stack and redirects to calendar instead of honoring route returnUrl data', () => {
    route.setSnapshot({
      params: { id: 'different-route' },
      queryParams: { returnUrl: '/admin' },
    });

    expect(guard.canActivate()).toBe(false);
    expect(router.navigate).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['tabs', 'calendar']);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(router.createUrlTree).not.toHaveBeenCalled();
  });

  it('uses the current imperative redirect on each denied activation rather than returning a replacement UrlTree', () => {
    guard.canActivate();
    guard.canActivate();

    expect(router.navigate).toHaveBeenCalledTimes(2);
    expect(router.navigate.mock.calls).toEqual([
      [['tabs', 'calendar']],
      [['tabs', 'calendar']],
    ]);
  });
});
