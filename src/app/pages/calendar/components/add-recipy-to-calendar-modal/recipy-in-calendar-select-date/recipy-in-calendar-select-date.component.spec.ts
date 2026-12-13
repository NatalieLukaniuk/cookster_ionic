import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCalendarDatabaseItemFixture, createCalendarDateFixture, createMealTimeFixture, createRecipeFixture, createRecipiesServiceMock, createUserDataServiceMock } from 'src/testing/mocks';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { RecipyInCalendarSelectDateComponent } from './recipy-in-calendar-select-date.component';

describe('RecipyInCalendarSelectDateComponent', () => {
  let fixture: ComponentFixture<RecipyInCalendarSelectDateComponent>;
  let component: RecipyInCalendarSelectDateComponent;
  let recipies = createRecipiesServiceMock();
  let planned = signal([createCalendarDatabaseItemFixture()]);
  let userData = createUserDataServiceMock({ userPlannedRecipies: planned.asReadonly() });

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(createCalendarDateFixture(new Date(2026, 2, 1, 23, 59, 30)));
    recipies = createRecipiesServiceMock();
    recipies.setRecipies([createRecipeFixture()]);
    planned = signal([createCalendarDatabaseItemFixture()]);
    userData = createUserDataServiceMock({ userPlannedRecipies: planned.asReadonly() });
    await TestBed.configureTestingModule({
      declarations: [RecipyInCalendarSelectDateComponent],
      imports: [CommonModule],
      providers: [
        { provide: RecipiesService, useValue: recipies },
        { provide: UserDataService, useValue: userData },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(RecipyInCalendarSelectDateComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('initializes the selected value and date signal from the input without normalizing its instant', () => {
    const initial = '2026-03-02T00:15:00+02:00';
    fixture.componentRef.setInput('initialValue', initial);
    fixture.detectChanges();

    expect(component.value).toBe(initial);
    expect(component.$selectedDate()).toBe(initial);
    expect(new Date(component.value).toISOString()).toBe('2026-03-01T22:15:00.000Z');
  });

  it('emits every native selection event as received, including duplicates', () => {
    const changed = vi.fn<(value: string) => void>();
    component.valueChanged.subscribe(changed);
    const event = { detail: { value: '2026-03-02T00:15:00+02:00' } };

    component.onSelectionChanged(event);
    component.onSelectionChanged(event);

    expect(changed).toHaveBeenCalledTimes(2);
    expect(changed).toHaveBeenNthCalledWith(1, event.detail.value);
    expect(changed).toHaveBeenNthCalledWith(2, event.detail.value);
    expect(component.value).toBeUndefined();
  });

  it('formats zero and single-digit times with leading zeroes', () => {
    expect(component.fixTime(0)).toBe('00');
    expect(component.fixTime(7)).toBe('07');
    expect(component.fixTime(12)).toBe('12');
  });

  it('derives unique sorted shortcuts for recent planned recipe times', () => {
    const date = createCalendarDateFixture(new Date(2026, 2, 1, 8, 0));
    planned.set([
      createCalendarDatabaseItemFixture({ endTime: date }),
      createCalendarDatabaseItemFixture({ entryId: 'calendar-2', endTime: createCalendarDateFixture(new Date(2026, 2, 1, 8, 0)) }),
      createCalendarDatabaseItemFixture({ entryId: 'calendar-3', endTime: createCalendarDateFixture(new Date(2026, 2, 1, 7, 5)) }),
      createCalendarDatabaseItemFixture({ entryId: 'calendar-4', endTime: createCalendarDateFixture(new Date(2026, 1, 1, 7, 0)) }),
    ]);

    expect(component.$timeShortcuts()).toEqual([createMealTimeFixture(7, 5), createMealTimeFixture(8, 0)]);
  });

  it('changes the selected time while retaining the date across midnight boundaries', () => {
    fixture.componentRef.setInput('initialValue', '2026-03-01T23:59:00');
    fixture.detectChanges();
    const changed = vi.fn<(value: string) => void>();
    component.valueChanged.subscribe(changed);

    component.changeTime(createMealTimeFixture(0, 5));

    expect(component.value).toBeInstanceOf(Date);
    expect(component.value.getDate()).toBe(1);
    expect(component.value.getHours()).toBe(0);
    expect(component.value.getMinutes()).toBe(5);
    expect(component.$selectedDate()).toBe(changed.mock.calls[0]?.[0]);
    expect(changed).toHaveBeenCalledOnce();
  });

  it('uses the frozen current date when no selection exists and emits the changed time', () => {
    const changed = vi.fn<(value: string) => void>();
    component.valueChanged.subscribe(changed);

    component.changeTime(createMealTimeFixture(0, 5));

    expect(component.value).toBeInstanceOf(Date);
    expect(component.value.getFullYear()).toBe(2026);
    expect(component.value.getMonth()).toBe(2);
    expect(component.value.getDate()).toBe(1);
    expect(component.value.getHours()).toBe(0);
    expect(component.value.getMinutes()).toBe(5);
    expect(changed).toHaveBeenCalledOnce();
  });

  it('lists planned recipes for the selected local date in end-time order', () => {
    const recipe = createRecipeFixture({ id: 'recipe-1' });
    recipies.setRecipies([recipe]);
    planned.set([
      createCalendarDatabaseItemFixture({
        entryId: 'later',
        endTime: createCalendarDateFixture(new Date(2026, 2, 1, 18, 0)),
      }),
      createCalendarDatabaseItemFixture({
        entryId: 'earlier',
        endTime: createCalendarDateFixture(new Date(2026, 2, 1, 9, 0)),
      }),
      createCalendarDatabaseItemFixture({
        entryId: 'other-day',
        endTime: createCalendarDateFixture(new Date(2026, 2, 2, 9, 0)),
      }),
    ]);
    fixture.componentRef.setInput('initialValue', '2026-03-01T12:00:00');
    fixture.detectChanges();

    expect(component.$recipiesForSelectedDate().map(item => item.entryId)).toEqual(['earlier', 'later']);
    expect(component.$recipiesForSelectedDate().map(item => item.name)).toEqual([recipe.name, recipe.name]);
  });

  it('notifies teardown subscribers once when destroyed', () => {
    const destroyed = vi.fn();
    component.destroyed$.subscribe(destroyed);

    fixture.destroy();

    expect(destroyed).toHaveBeenCalledOnce();
  });
});
