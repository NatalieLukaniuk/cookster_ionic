import { DatePipe } from '@angular/common';
import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createCalendarItemFixture, setComponentInputs } from 'src/testing/mocks';
import { CalendarTimelineRecipyComponent } from './calendar-timeline-recipy.component';

@Component({ selector: 'app-image', template: '' })
class ImageStubComponent {}

describe('CalendarTimelineRecipyComponent', () => {
  let fixture: ComponentFixture<CalendarTimelineRecipyComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CalendarTimelineRecipyComponent, ImageStubComponent],
      schemas: [NO_ERRORS_SCHEMA],
    });
    fixture = TestBed.createComponent(CalendarTimelineRecipyComponent);
  });

  it('does not render details when the calendar recipe is missing', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.recipy-wrapper')).toBeNull();
  });

  it('renders the recipe title, end time, portions, and portion amount', () => {
    const recipy = createCalendarItemFixture({
      name: 'Borscht',
      endTime: new Date('2026-01-01T18:30:00.000Z'),
      portions: 3,
      amountPerPortion: 275,
      photo: undefined,
    });
    setComponentInputs(fixture, { recipy });

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Borscht');
    expect(text).toContain(new DatePipe('en-US').transform(recipy.endTime, 'HH:mm'));
    expect(text).toContain('3 порцій');
    expect(text).toContain('275 г/порцію');
  });

  it('renders an image only when the recipe has a photo', () => {
    setComponentInputs(fixture, { recipy: createCalendarItemFixture({ photo: 'recipe.jpg' }) });
    expect((fixture.nativeElement as HTMLElement).querySelector('app-image')).not.toBeNull();

    setComponentInputs(fixture, { recipy: createCalendarItemFixture({ photo: undefined }) });
    expect((fixture.nativeElement as HTMLElement).querySelector('app-image')).toBeNull();
  });

  it('forwards one click with the original recipe and does not mutate it', () => {
    const recipy = createCalendarItemFixture({ portions: 2 });
    const snapshot = structuredClone(recipy);
    const listener = vi.fn();
    fixture.componentInstance.recipyClicked.subscribe(listener);
    setComponentInputs(fixture, { recipy });

    (fixture.nativeElement as HTMLElement).querySelector('.recipy-wrapper')?.click();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(recipy);
    expect(recipy).toEqual(snapshot);
  });
});
