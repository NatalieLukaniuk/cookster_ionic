/* tslint:disable:no-unused-variable */
import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RecipySorting, RecipySortingDirection } from 'src/app/models/filters.models';
import { DishType } from 'src/app/models/recipies.models';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import {
  createDataMappingServiceMock,
  createDuplicateCollectionNamesFixture,
  createDuplicateDishTagsFixture,
  createDuplicateIngredientIdsFixture,
  createFiltersServiceMock,
  makeFilters,
} from 'src/testing/mocks';
import { FiltersService } from '../../services/filters.service';
import { ActiveFiltersWidgetComponent } from './active-filters-widget.component';

describe('ActiveFiltersWidgetComponent', () => {
  let fixture: ComponentFixture<ActiveFiltersWidgetComponent>;
  let component: ActiveFiltersWidgetComponent;
  let filters: ReturnType<typeof createFiltersServiceMock>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;

  beforeEach(async () => {
    filters = createFiltersServiceMock();
    mapping = createDataMappingServiceMock({
      getProductNameById: vi.fn((id: string) => ({
        'product-1': 'Pomidor',
        'product-2': 'Syr',
      } as Record<string, string>)[id] ?? ''),
    });
    await TestBed.configureTestingModule({
      declarations: [ActiveFiltersWidgetComponent],
      imports: [CommonModule],
      providers: [
        { provide: FiltersService, useValue: filters },
        { provide: DataMappingService, useValue: mapping },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ActiveFiltersWidgetComponent);
    component = fixture.componentInstance;
  });

  it('renders no active chips for the default empty filters', () => {
    fixture.detectChanges();

    expect(component.isShowWidget).toBe(false);
    expect(fixture.nativeElement.querySelectorAll('ion-chip')).toHaveLength(0);
  });

  it('renders duplicate filter IDs without collapsing readable labels', () => {
    filters.currentFilters.set(
      makeFilters({
        ingredientsToInclude: createDuplicateIngredientIdsFixture('product-1'),
        tagsToShow: createDuplicateDishTagsFixture(DishType['соуси']),
        collectionsToInclude: createDuplicateCollectionNamesFixture('Saved'),
      })
    );
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text.match(/Pomidor/g)).toHaveLength(2);
    expect(text.match(/соуси/g)).toHaveLength(2);
    expect(text.match(/Saved/g)).toHaveLength(2);
  });

  it('renders unknown ingredient and tag IDs as empty semantic labels', () => {
    filters.currentFilters.set(
      makeFilters({
        ingredientsToExclude: ['missing-product'],
        tagsToExclude: [999],
      })
    );
    fixture.detectChanges();

    const chips = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('ion-chip'));
    expect(chips).toHaveLength(2);
    expect(chips.map((chip) => chip.getAttribute('aria-label'))).toEqual([
      'Прибрати виключений інгредієнт: ',
      'Прибрати виключений тег: ',
    ]);
    expect(component.getIngredientText('missing-product')).toBe('');
    expect(component.getTagsText(999)).toBe('');
  });

  it.each([
    ['removeTagToShow', 'toggleTagToShow', DishType['салати']],
    ['removeTagToExclude', 'toggleTagToExclude', DishType['десерти']],
    ['removeIngrToInclude', 'toggleIngredsToshow', 'product-1'],
    ['removeIngrToExclude', 'toggleIngredsToNotshow', 'product-2'],
    ['removeCollection', 'toggleCollectionToShow', 'Saved'],
  ] as const)('%s delegates exactly once to %s', (action, method, value) => {
    component[action](value);

    expect(filters[method]).toHaveBeenCalledOnce();
    expect(filters[method]).toHaveBeenCalledWith(value);
  });

  it('clears search exactly once', () => {
    component.removeSearch();

    expect(filters.clearSearch).toHaveBeenCalledOnce();
  });

  it('clears both sorting field and direction through one reset call', () => {
    filters.currentFilters.set(
      makeFilters({
        sorting: RecipySorting.ByActivePreparationTime,
        sortingDirection: RecipySortingDirection.BigToSmall,
      })
    );

    component.clearSorting();

    expect(filters.resetSortingToDefault).toHaveBeenCalledOnce();
  });

  it('maps every sorting field to its active-widget label', () => {
    expect(component.getOptionLabel(RecipySorting.Default)).toBe('без сортування');
    expect(component.getOptionLabel(RecipySorting.ByActivePreparationTime)).toBe('за активним часом приготування');
    expect(component.getOptionLabel(RecipySorting.ByLastPrepared)).toBe('за останнім приготуванням');
    expect(component.getOptionLabel(RecipySorting.ByTotalPreparationTime)).toBe('за загальним часом приготування');
    expect(component.getOptionLabel('stale-option')).toBe('');
  });

  it('shows and removes a search-only chip with one action', () => {
    filters.currentFilters.set(makeFilters({ search: 'pasta' }));
    fixture.detectChanges();

    const chip = fixture.nativeElement.querySelector('.search-bar ion-chip') as HTMLElement;
    expect(chip.getAttribute('aria-label')).toBe('Прибрати пошук: pasta');
    chip.click();

    expect(filters.clearSearch).toHaveBeenCalledOnce();
  });
});
