import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { createAdvancePreparationRecipeFixture, createRecipeFixture } from 'src/testing/mocks';
import { LastPreparedDatePipe } from 'src/app/shared/pipes/last-prepared-date.pipe';
import { NormalizeTimePipe } from 'src/app/shared/pipes/normalize-time.pipe';
import { RecipyInCalendarShortViewComponent } from './recipy-in-calendar-short-view.component';

describe('RecipyInCalendarShortViewComponent', () => {
  let fixture: ComponentFixture<RecipyInCalendarShortViewComponent>;
  let component: RecipyInCalendarShortViewComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        RecipyInCalendarShortViewComponent,
        LastPreparedDatePipe,
        NormalizeTimePipe,
      ],
      imports: [CommonModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(RecipyInCalendarShortViewComponent);
    component = fixture.componentInstance;
  });

  it('emits the selected recipe once when the compact card is clicked', () => {
    const recipy = createRecipeFixture();
    const selected = vi.fn();
    fixture.componentRef.setInput('recipy', recipy);
    component.recipyClicked.subscribe(selected);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector('ion-item')?.dispatchEvent(new Event('click'));

    expect(selected).toHaveBeenCalledOnce();
    expect(selected).toHaveBeenCalledWith(recipy);
  });

  it('calculates active, passive, and combined preparation minutes across steps', () => {
    const recipy = createRecipeFixture({
      steps: [
        { description: 'Mix', timeActive: 10, timePassive: 20 },
        { description: 'Bake', timeActive: 5, timePassive: 0 },
      ],
    });

    expect(component.activePreparationTime(recipy)).toBe(15);
    expect(component.passivePreparationTime(recipy)).toBe(20);
    expect(component.preparationTime(recipy)).toBe(35);
  });

  it('identifies the advance-preparation dish type', () => {
    const advancePrep = createAdvancePreparationRecipeFixture();
    const ordinary = createRecipeFixture();

    expect(component.isNeedsAdvancePreparation(advancePrep)).toBe(true);
    expect(component.isNeedsAdvancePreparation(ordinary)).toBe(false);
  });

  it('returns zero preparation time when a recipe has no steps', () => {
    const recipy = createRecipeFixture({ steps: [] });

    expect(component.activePreparationTime(recipy)).toBe(0);
    expect(component.passivePreparationTime(recipy)).toBe(0);
    expect(component.preparationTime(recipy)).toBe(0);
  });

  it('currently propagates missing step timing fields as NaN', () => {
    const recipy = createRecipeFixture({
      steps: [{ description: 'Unspecified', timeActive: undefined as unknown as number, timePassive: undefined as unknown as number }],
    });

    expect(component.activePreparationTime(recipy)).toBeNaN();
    expect(component.passivePreparationTime(recipy)).toBeNaN();
    expect(component.preparationTime(recipy)).toBeNaN();
  });
});
