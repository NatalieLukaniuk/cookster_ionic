import { CommonModule, DatePipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createCalendarItemFixture, setComponentInputs } from 'src/testing/mocks';
import { CalendarPdfPreviewShortRecipyComponent } from './calendar-pdf-preview-short-recipy.component';

@Component({ selector: 'app-image', template: '' })
class ImageStubComponent {
  @Input() imagePath?: string;
  @Input() isPrint = false;
}

describe('CalendarPdfPreviewShortRecipyComponent', () => {
  let fixture: ComponentFixture<CalendarPdfPreviewShortRecipyComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CalendarPdfPreviewShortRecipyComponent, ImageStubComponent],
      imports: [CommonModule],
    });
    fixture = TestBed.createComponent(CalendarPdfPreviewShortRecipyComponent);
  });

  it('renders an empty summary when the optional input is missing without console errors', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.recipy-content')).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('renders long titles, the scheduled date/time, portions, and optional photo', () => {
    const recipy = createCalendarItemFixture({
      name: 'A very long recipe title that remains readable in a compact printable summary',
      endTime: new Date('2026-01-02T18:30:00.000Z'),
      portions: 3,
      amountPerPortion: 275,
      calorificValue: 200,
      photo: 'recipe.jpg',
    });

    setComponentInputs(fixture, { recipy });

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain(recipy.name);
    expect(element.querySelector('.recipy-date-time')?.textContent).toContain(
      new DatePipe('en-US').transform(recipy.endTime, 'HH:mm'),
    );
    expect(element.textContent).toContain(new DatePipe('en-US').transform(recipy.endTime, 'dd.MM.yyyy'));
    expect(element.textContent).toContain('3 порцій');
    expect(element.textContent).toContain('275 гр/порцію');
    expect(element.textContent).toContain('550 ккал/порцію');
    expect(element.querySelector('app-image')).not.toBeNull();
  });

  it('handles missing optional data and does not mutate its input', () => {
    const recipy = createCalendarItemFixture({
      photo: undefined,
      calorificValue: undefined,
      prepStart: undefined,
    });
    const snapshot = structuredClone(recipy);

    setComponentInputs(fixture, { recipy });

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('app-image')).toBeNull();
    expect(element.textContent).not.toContain('ккал/порцію');
    expect(recipy).toEqual(snapshot);
  });
});
