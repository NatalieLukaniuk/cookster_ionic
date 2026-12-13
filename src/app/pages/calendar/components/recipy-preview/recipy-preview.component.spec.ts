import { CommonModule } from '@angular/common';
import { Component, Input, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createActivatedRouteMock,
  createAdvancePreparationRecipeFixture,
  createCalendarItemFixture,
  createCalendarServiceMock,
  createRouterMock,
  createUserDataServiceMock,
} from 'src/testing/mocks';
import { CalendarService } from 'src/app/pages/calendar/calendar.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { NormalizeTimePipe } from 'src/app/shared/pipes/normalize-time.pipe';
import { RecipyPreviewComponent } from './recipy-preview.component';

@Component({ selector: 'app-image', template: '' })
class ImageStubComponent {
  @Input() imagePath?: string;
}

describe('RecipyPreviewComponent', () => {
  let fixture: ComponentFixture<RecipyPreviewComponent>;
  let calendar: ReturnType<typeof createCalendarServiceMock>;
  let router: ReturnType<typeof createRouterMock>;
  let route: ReturnType<typeof createActivatedRouteMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(() => {
    calendar = createCalendarServiceMock();
    router = createRouterMock();
    route = createActivatedRouteMock();
    userData = createUserDataServiceMock();
    TestBed.configureTestingModule({
      declarations: [RecipyPreviewComponent, ImageStubComponent, NormalizeTimePipe],
      imports: [CommonModule],
      providers: [
        { provide: CalendarService, useValue: calendar },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route },
        { provide: UserDataService, useValue: userData },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    });
  });

  function createFixture(recipe = createCalendarItemFixture()) {
    fixture = TestBed.createComponent(RecipyPreviewComponent);
    fixture.componentInstance.recipy = recipe;
    fixture.detectChanges();
    return fixture;
  }

  it('initializes advance-preparation state, ingredient text, steps, and active/passive times', () => {
    const recipe = createAdvancePreparationRecipeFixture({
      steps: [
        { description: 'Soak', timeActive: 15, timePassive: 120 },
        { description: 'Cook', timeActive: 20, timePassive: 30 },
      ],
    });
    const scheduled = createCalendarItemFixture({
      ...recipe,
      endTime: new Date('2026-03-01T10:00:00.000Z'),
      prepStart: new Date('2026-02-28T07:15:00.000Z'),
    });
    createFixture(scheduled);

    expect(fixture.componentInstance.showNeedsAdvancePreparation).toBe(true);
    expect(fixture.componentInstance.activePreparationTime()).toBe(35);
    expect(fixture.componentInstance.passivePreparationTime()).toBe(150);
    expect(fixture.componentInstance.recipyPrep).toEqual(['Soak', 'Cook']);
    expect(fixture.componentInstance.recipyIngredients).toEqual(scheduled.ingrediends.map(item => item.ingredient));
    expect(fixture.nativeElement.textContent).toContain('Test recipe');
  });

  it('opens the routed full recipe, closes the preview, and emits edit events with the same recipe', () => {
    const recipe = createCalendarItemFixture();
    createFixture(recipe);
    const closed = vi.fn();
    const edited = vi.fn();
    fixture.componentInstance.closePopover.subscribe(closed);
    fixture.componentInstance.editClicked.subscribe(edited);

    fixture.componentInstance.viewRecipy();
    expect(calendar.openRecipy).toHaveBeenCalledWith(recipe);
    expect(router.navigate).toHaveBeenCalledWith(['view-recipies'], { relativeTo: route });
    expect(closed).toHaveBeenCalledOnce();

    fixture.componentInstance.onEditRecipy();
    expect(closed).toHaveBeenCalledTimes(2);
    expect(edited).toHaveBeenCalledWith(recipe);
  });

  it('removes a recipe directly and preserves the current overflow formatting rules', () => {
    const recipe = createCalendarItemFixture({
      endTime: new Date('2026-03-01T10:00:00.000Z'),
      prepStart: new Date('2026-03-01T08:00:00.000Z'),
    });
    createFixture(recipe);
    expect(fixture.componentInstance.getIsOverflowing()).toBe(false);
    expect(fixture.componentInstance.getFormatting()).toBe('HH:mm');
    fixture.componentInstance.onDelete();
    expect(userData.removeRecipyFromCalendar).toHaveBeenCalledWith(recipe);

    fixture.componentInstance.recipy = {
      ...recipe,
      prepStart: new Date(2026, 1, 28, 23),
    };
    fixture.detectChanges();
    expect(fixture.componentInstance.getIsOverflowing()).toBe(true);
    expect(fixture.componentInstance.getFormatting()).toBe('EEE, dd.MM, HH:mm');

    fixture.componentInstance.recipy = { ...recipe, prepStart: undefined };
    expect(fixture.componentInstance.getIsOverflowing()).toBe(false);
  });
});
