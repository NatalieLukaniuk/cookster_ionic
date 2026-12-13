import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DishType } from 'src/app/models/recipies.models';
import { createDuplicateDishTagsFixture, createFiltersServiceMock } from 'src/testing/mocks';
import { FiltersService } from '../../services/filters.service';
import { DishTypeSelectorComponent } from './dish-type-selector.component';

describe('DishTypeSelectorComponent', () => {
  let fixture: ComponentFixture<DishTypeSelectorComponent>;
  let component: DishTypeSelectorComponent;
  let filters: ReturnType<typeof createFiltersServiceMock>;

  beforeEach(async () => {
    filters = createFiltersServiceMock();
    await TestBed.configureTestingModule({
      declarations: [DishTypeSelectorComponent],
      imports: [CommonModule],
      providers: [{ provide: FiltersService, useValue: filters }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(DishTypeSelectorComponent);
    component = fixture.componentInstance;
  });

  it('exposes every numeric DishType once in enum order', () => {
    const expected = Object.values(DishType).filter(
      (value): value is DishType => typeof value === 'number',
    );

    expect(component.tags).toEqual(expected);
  });

  it('renders readable and accessible labels for all tags', () => {
    fixture.detectChanges();
    const chips = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('ion-chip'));

    expect(chips).toHaveLength(component.tags.length);
    expect(chips.every(chip => chip.getAttribute('aria-label')?.length)).toBe(true);
    expect(chips[0].textContent).toContain(DishType[DishType['святкові страви']]);
  });

  it('marks duplicate active IDs as checked through the shared active tag state', () => {
    const duplicateTags = createDuplicateDishTagsFixture(DishType['соуси']);
    filters.currentFilters.update(current => ({ ...current, tagsToShow: duplicateTags }));
    fixture.detectChanges();

    expect(component.checkedTags()).toEqual(duplicateTags);
    const sauceChip = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('ion-chip'))
      .find(chip => chip.getAttribute('aria-label') === 'соуси');
    expect(sauceChip?.getAttribute('aria-pressed')).toBe('true');
  });

  it('switches checked state to tagsToExclude in exclude mode', () => {
    filters.currentFilters.update(current => ({
      ...current,
      tagsToShow: [DishType['салати']],
      tagsToExclude: [DishType['десерти']],
    }));
    fixture.componentRef.setInput('isTagsToShow', false);
    fixture.detectChanges();

    expect(component.checkedTags()).toEqual([DishType['десерти']]);
  });

  it('delegates clicks to toggleTagToShow in include mode', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('ion-chip') as HTMLElement).click();

    expect(filters.toggleTagToShow).toHaveBeenCalledOnce();
    expect(filters.toggleTagToShow).toHaveBeenCalledWith(component.tags[0]);
    expect(filters.toggleTagToExclude).not.toHaveBeenCalled();
  });

  it('delegates selected and unknown tags to toggleTagToExclude in exclude mode', () => {
    fixture.componentRef.setInput('isTagsToShow', false);

    component.onTagCheck(DishType['салати']);
    component.onTagCheck(999 as DishType);

    expect(filters.toggleTagToExclude.mock.calls).toEqual([
      [DishType['салати']],
      [999],
    ]);
    expect(filters.toggleTagToShow).not.toHaveBeenCalled();
  });

  it('returns an empty readable label for an unknown enum value', () => {
    expect(component.getTagsText(999)).toBe('');
  });
});
