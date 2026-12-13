import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import moment from 'moment';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  createCalendarDateFixture,
  createCalendarItemFixture,
  createCalendarServiceMock,
  createOverflowingRecipeFixture,
  createRecipeFixture,
  createRecipiesServiceMock,
  createUserDataServiceMock,
} from 'src/testing/mocks';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { CalendarReworkedService } from '../../calendar-reworked.service';
import { CalendarComponent } from './calendar.component';

describe('CalendarComponent smart wrapper', () => {
  let fixture: ComponentFixture<CalendarComponent>;
  let component: CalendarComponent;
  let recipies = createRecipiesServiceMock();
  let planned = signal([createOverflowingRecipeFixture()]);
  let currentDayRecipies = signal([createCalendarItemFixture()]);
  let calendar = createCalendarServiceMock();

  const selectedDay = createCalendarDateFixture(new Date(2026, 2, 1, 12));
  const configure = async () => {
    recipies = createRecipiesServiceMock();
    planned = signal([createOverflowingRecipeFixture()]);
    currentDayRecipies = signal([]);
    calendar = createCalendarServiceMock({
      getCurrentDay: signal(moment(selectedDay)).asReadonly(),
      currentDayRecipies: currentDayRecipies.asReadonly(),
    });
    const userData = createUserDataServiceMock({
      userPlannedRecipies: planned.asReadonly(),
    });
    await TestBed.configureTestingModule({
      declarations: [CalendarComponent],
      providers: [
        { provide: RecipiesService, useValue: recipies },
        { provide: UserDataService, useValue: userData },
        { provide: CalendarReworkedService, useValue: calendar },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(CalendarComponent);
    component = fixture.componentInstance;
  };

  beforeEach(async () => {
    await configure();
  });

  it('derives an overflowing recipe with preparation start details for the selected day', () => {
    recipies.setRecipies([
      createRecipeFixture({
        id: 'recipe-1',
        name: 'Overnight recipe',
        steps: [{ description: 'Prepare', timeActive: 150, timePassive: 0 }],
      }),
    ]);
    planned.set([
      createOverflowingRecipeFixture({
        endTime: createCalendarDateFixture(new Date(2026, 2, 2, 0, 30)),
      }),
    ]);

    const details = component.$currentDateDetails();

    expect(details).toHaveLength(1);
    expect(details[0]?.name).toBe('Overnight recipe');
    expect(details[0]?.entryId).toBe('calendar-1');
    expect(details[0]?.prepStart).toEqual(createCalendarDateFixture(new Date(2026, 2, 1, 22, 0)));
  });

  it('returns no derived recipes when the user has no planned entries', () => {
    recipies.setRecipies([createRecipeFixture()]);
    planned.set([]);

    expect(component.$currentDateDetails()).toEqual([]);
  });

  it('returns no derived recipes when recipe data is empty', () => {
    planned.set([
      createOverflowingRecipeFixture({
        endTime: createCalendarDateFixture(new Date(2026, 2, 2, 0, 30)),
      }),
    ]);
    recipies.setRecipies([]);

    expect(component.$currentDateDetails()).toEqual([]);
  });

  it('sorts a copied combined list without mutating calendar or user-owned inputs', () => {
    const recipe = createRecipeFixture({
      id: 'recipe-1',
      steps: [{ description: 'Prepare', timeActive: 150, timePassive: 0 }],
    });
    recipies.setRecipies([recipe]);
    const later = createCalendarItemFixture({
      id: recipe.id,
      endTime: createCalendarDateFixture(new Date(2026, 2, 1, 20, 0)),
      entryId: 'later',
    });
    const earlier = createCalendarItemFixture({
      id: recipe.id,
      endTime: createCalendarDateFixture(new Date(2026, 2, 1, 9, 0)),
      entryId: 'earlier',
    });
    const currentEntries = [later, earlier];
    currentDayRecipies.set(currentEntries);
    const overflowing = createOverflowingRecipeFixture({
      endTime: createCalendarDateFixture(new Date(2026, 2, 2, 0, 30)),
    });
    planned.set([overflowing]);
    const beforeCurrent = [...currentEntries];
    const beforePlannedEnd = overflowing.endTime.getTime();

    const details = component.$currentDateDetails();

    expect(details.map(item => item.entryId)).toEqual(['earlier', 'later', 'calendar-1']);
    expect(currentEntries).toEqual(beforeCurrent);
    expect(currentDayRecipies()).toBe(currentEntries);
    expect(planned()[0]).toBe(overflowing);
    expect(overflowing.endTime.getTime()).toBe(beforePlannedEnd);
    expect(overflowing.prepStart).toBeUndefined();
  });
});
