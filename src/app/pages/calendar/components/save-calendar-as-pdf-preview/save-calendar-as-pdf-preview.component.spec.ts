import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createCalendarCommentFixture,
  createCalendarItemFixture,
  createSaveAsPdfServiceMock,
} from 'src/testing/mocks';
import { SaveAsPdfService } from 'src/app/services/save-as-pdf.service';
import { SaveCalendarAsPdfPreviewComponent } from './save-calendar-as-pdf-preview.component';

describe('SaveCalendarAsPdfPreviewComponent', () => {
  let fixture: ComponentFixture<SaveCalendarAsPdfPreviewComponent>;
  let saveService: ReturnType<typeof createSaveAsPdfServiceMock>;

  beforeEach(() => {
    saveService = createSaveAsPdfServiceMock();
    TestBed.configureTestingModule({
      declarations: [SaveCalendarAsPdfPreviewComponent],
      imports: [CommonModule],
      providers: [{ provide: SaveAsPdfService, useValue: saveService }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    });
  });

  function initialize(
    recipies: ReturnType<typeof createCalendarItemFixture>[],
    comments: ReturnType<typeof createCalendarCommentFixture>[],
  ) {
    fixture = TestBed.createComponent(SaveCalendarAsPdfPreviewComponent);
    fixture.componentInstance.recipies = recipies;
    fixture.componentInstance.comments = comments;
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('groups meals and comments into breakfast/lunch/dinner and sorts dates chronologically', () => {
    const laterDinner = createCalendarItemFixture({ name: 'Later', endTime: new Date(2026, 2, 2, 18) });
    const earlierBreakfast = createCalendarItemFixture({ name: 'Breakfast', endTime: new Date(2026, 2, 1, 8, 30) });
    const earlierLunch = createCalendarItemFixture({ name: 'Lunch', endTime: new Date(2026, 2, 1, 12) });
    const comments = [
      createCalendarCommentFixture({ comment: 'Dinner note', date: new Date(2026, 2, 2, 17) }),
      createCalendarCommentFixture({ comment: 'Lunch note', date: new Date(2026, 2, 1, 15) }),
    ];

    const component = initialize([laterDinner, earlierLunch, earlierBreakfast], comments);

    expect(component.tree).toHaveLength(2);
    expect(component.tree[0].date).toEqual(earlierLunch.endTime);
    expect(component.tree[0].date.getDate()).toBe(1);
    expect(component.tree[0].breakfast).toEqual([earlierBreakfast]);
    expect(component.tree[0].lunch).toEqual([earlierLunch]);
    expect(component.tree[0].lunchComments).toEqual([comments[1]]);
    expect(component.tree[1].dinner).toEqual([laterDinner]);
    expect(component.tree[1].dinnerComments).toEqual([comments[0]]);
    expect(saveService.captureScreen).not.toHaveBeenCalled();
  });

  it('uses the existing meal cutoffs and leaves an empty preview tree empty', () => {
    const component = initialize([], []);
    expect(component.tree).toEqual([]);
    expect(component.getMealTime(createCalendarItemFixture({
      endTime: new Date(2026, 2, 1, 10, 59),
    }))).toBe('breakfast');
    expect(component.getMealTime(createCalendarItemFixture({
      endTime: new Date(2026, 2, 1, 11),
    }))).toBe('lunch');
    expect(component.getMealTime(createCalendarItemFixture({
      endTime: new Date(2026, 2, 1, 16),
    }))).toBe('dinner');
  });

  it('exports the rendered preview target without leaving the page on resolve or reject', async () => {
    initialize([], []);
    const preview = (fixture.nativeElement as HTMLElement).querySelector('#calendar-preview');
    expect(preview).not.toBeNull();

    saveService.captureScreen.mockResolvedValue(undefined);
    fixture.componentInstance.export();
    expect(saveService.captureScreen).toHaveBeenLastCalledWith('calendar-preview', 'menu');
    expect((fixture.nativeElement as HTMLElement).querySelector('#calendar-preview')).toBe(preview);

    const failedCapture = Promise.reject(new Error('capture failed'));
    saveService.captureScreen.mockReturnValue(failedCapture);
    fixture.componentInstance.export();
    await expect(failedCapture).rejects.toThrow('capture failed');
    expect(saveService.captureScreen).toHaveBeenLastCalledWith('calendar-preview', 'menu');
    expect((fixture.nativeElement as HTMLElement).querySelector('#calendar-preview')).toBe(preview);
  });
});
