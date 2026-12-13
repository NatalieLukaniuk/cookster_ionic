import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RecipySorting, RecipySortingDirection } from 'src/app/models/filters.models';
import { createFiltersServiceMock, createSortingOptionsFixture } from 'src/testing/mocks';
import { FiltersService } from '../../services/filters.service';
import { SortingFilterComponent } from './sorting-filter.component';

describe('SortingFilterComponent', () => {
  let fixture: ComponentFixture<SortingFilterComponent>;
  let component: SortingFilterComponent;
  let filters: ReturnType<typeof createFiltersServiceMock>;

  beforeEach(async () => {
    filters = createFiltersServiceMock();
    await TestBed.configureTestingModule({
      declarations: [SortingFilterComponent],
      imports: [CommonModule],
      providers: [{ provide: FiltersService, useValue: filters }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(SortingFilterComponent);
    component = fixture.componentInstance;
  });

  it('shows all sorting options except last prepared for a guest', () => {
    fixture.detectChanges();

    expect(component.sortingOptions()).toEqual([
      RecipySorting.Default,
      RecipySorting.ByTotalPreparationTime,
      RecipySorting.ByActivePreparationTime,
    ]);
    expect(fixture.nativeElement.querySelectorAll('ion-select-option')).toHaveLength(3);
  });

  it('shows every sorting option for a logged-in user', () => {
    fixture.componentRef.setInput('isUserLoggedIn', true);
    fixture.detectChanges();

    expect(component.sortingOptions()).toEqual(createSortingOptionsFixture());
    expect(fixture.nativeElement.querySelectorAll('ion-select-option')).toHaveLength(4);
  });

  it.each([
    [RecipySorting.Default, 'без сортування'],
    [RecipySorting.ByLastPrepared, 'останнім приготуванням'],
    [RecipySorting.ByTotalPreparationTime, 'загальним часом приготування'],
    [RecipySorting.ByActivePreparationTime, 'активним часом приготування'],
  ] as const)('returns the exact label for sorting option %s', (option, label) => {
    expect(component.getOptionLabel(option)).toBe(label);
  });

  it('returns an empty label for an unknown sorting option', () => {
    expect(component.getOptionLabel('stale-option')).toBe('');
  });

  it('delegates every sorting value from the Ionic event unchanged', () => {
    for (const option of createSortingOptionsFixture()) {
      component.onSortingChange(new CustomEvent('ionChange', { detail: { value: option } }));
    }

    expect(filters.toggleSorting.mock.calls).toEqual(
      createSortingOptionsFixture().map(option => [option]),
    );
  });

  it('toggles sorting direction exactly once per action', () => {
    component.toggleSortingDirection();
    component.toggleSortingDirection();

    expect(filters.toggleSortingDirection).toHaveBeenCalledTimes(2);
  });

  it('preserves a stale excluded current sort without changing service state', () => {
    filters.currentFilters.update(current => ({
      ...current,
      sorting: RecipySorting.ByLastPrepared,
      sortingDirection: RecipySortingDirection.BigToSmall,
    }));
    fixture.detectChanges();

    expect(component.$sorting()).toBe(RecipySorting.ByLastPrepared);
    expect(component.$sortingDirection()).toBe(RecipySortingDirection.BigToSmall);
    expect(component.sortingOptions()).not.toContain(RecipySorting.ByLastPrepared);
    expect(filters.toggleSorting).not.toHaveBeenCalled();
    expect(filters.resetSortingToDefault).not.toHaveBeenCalled();
  });
});
