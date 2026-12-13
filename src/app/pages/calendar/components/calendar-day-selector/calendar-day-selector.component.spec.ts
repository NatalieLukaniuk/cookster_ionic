import { DatePipe } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import moment, { Moment } from 'moment';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CalendarReworkedService } from '../../calendar-reworked.service';
import { createCalendarServiceMock, createDateRolloverFixture } from 'src/testing/mocks';
import { CalendarDaySelectorComponent } from './calendar-day-selector.component';

describe('CalendarDaySelectorComponent', () => {
  let fixture: ComponentFixture<CalendarDaySelectorComponent>;
  let component: CalendarDaySelectorComponent;
  let selected: Moment;
  let calendar: ReturnType<typeof createCalendarServiceMock> & {
    getCurrentDay: ReturnType<typeof vi.fn<() => Moment>>;
    setCurrentDay: ReturnType<typeof vi.fn<(date: Moment) => void>>;
  };

  beforeEach(async () => {
    selected = moment('2026-03-01T12:00:00.000Z');
    calendar = createCalendarServiceMock({
      getCurrentDay: vi.fn(() => selected),
      setCurrentDay: vi.fn<(date: Moment) => void>(),
    }) as typeof calendar;
    await TestBed.configureTestingModule({
      declarations: [CalendarDaySelectorComponent],
      imports: [DatePipe],
      providers: [{ provide: CalendarReworkedService, useValue: calendar }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(CalendarDaySelectorComponent);
    component = fixture.componentInstance;
  });

  it('moves backward exactly once without mutating service-owned date state', () => {
    const original = selected.toISOString();

    component.goPreviousDay();

    expect(calendar.getCurrentDay).toHaveBeenCalledOnce();
    expect(calendar.setCurrentDay).toHaveBeenCalledOnce();
    expect(calendar.setCurrentDay.mock.calls[0]?.[0].format('YYYY-MM-DD')).toBe('2026-02-28');
    expect(selected.toISOString()).toBe(original);
  });

  it('moves forward across a date rollover exactly once without mutating the cached date', () => {
    const rollover = createDateRolloverFixture();
    selected = moment(rollover.before);
    const original = selected.toISOString();

    component.goNextDay();

    const next = calendar.setCurrentDay.mock.calls[0]?.[0];
    expect(calendar.setCurrentDay).toHaveBeenCalledOnce();
    expect(next?.format('YYYY-MM-DD HH:mm')).toBe('2026-03-02 23:59');
    expect(selected.toISOString()).toBe(original);
  });

  it('emits one service update per previous and next control click', () => {
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('ion-button') as NodeListOf<HTMLElement>;

    buttons[0].click();
    buttons[1].click();

    expect(calendar.setCurrentDay).toHaveBeenCalledTimes(2);
    expect(calendar.setCurrentDay.mock.calls[0]?.[0].format('YYYY-MM-DD')).toBe('2026-02-28');
    expect(calendar.setCurrentDay.mock.calls[1]?.[0].format('YYYY-MM-DD')).toBe('2026-03-02');
  });

  it('does not call the service for an invalid or empty date state', () => {
    selected = moment.invalid();
    component.goPreviousDay();
    component.goNextDay();

    calendar.getCurrentDay.mockReturnValue(null as unknown as Moment);
    component.goPreviousDay();
    component.goNextDay();

    expect(calendar.setCurrentDay).not.toHaveBeenCalled();
  });

  it('does not mutate the cached moment if date service persistence fails', () => {
    const original = selected.toISOString();
    calendar.setCurrentDay.mockImplementation(() => {
      throw new Error('date persistence failed');
    });

    expect(() => component.goNextDay()).toThrow('date persistence failed');
    expect(calendar.setCurrentDay).toHaveBeenCalledOnce();
    expect(selected.toISOString()).toBe(original);
  });

  it('renders the cached date between reachable previous and next controls', () => {
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('ion-button')).toHaveLength(2);
    expect(element.querySelector('.date-title')?.textContent).toContain(
      new DatePipe('en-US').transform(selected.toDate(), 'EEE, d MMM') ?? '',
    );
  });
});
