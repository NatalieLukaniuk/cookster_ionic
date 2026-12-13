/* tslint:disable:no-unused-variable */

import { TestBed } from '@angular/core/testing';
import { describe, beforeEach, expect, it, vi } from 'vitest';

import { DEFAULT_SORTING, DEFAULT_SORTING_DIRECTION } from '../components/sorting-filter/sorting-filter.component';
import { RecipySorting, RecipySortingDirection } from 'src/app/models/filters.models';
import { FiltersService } from './filters.service';

describe('FiltersService', () => {
  let service: FiltersService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [FiltersService]
    });
    service = TestBed.inject(FiltersService);
  });

  it('starts with cleared filters and hidden widget', () => {
    expect(service.getCurrentFilters()).toEqual({
      ingredientsToExclude: [],
      ingredientsToInclude: [],
      maxPrepTime: 0,
      tagsToShow: [],
      tagsToExclude: [],
      collectionsToInclude: [],
      search: '',
      sorting: DEFAULT_SORTING,
      sortingDirection: DEFAULT_SORTING_DIRECTION,
    });
    expect(service.isShowWidget()).toBe(false);
  });

  it('toggles ingredient include and exclude sets independently without duplicates', () => {
    service.toggleIngredsToshow('tomato');
    service.toggleIngredsToshow('tomato');
    service.toggleIngredsToshow('salt');
    service.toggleIngredsToNotshow('tomato');

    expect(service.getCurrentFilters()).toMatchObject({
      ingredientsToInclude: ['salt'],
      ingredientsToExclude: ['tomato'],
    });

    service.toggleIngredsToNotshow('tomato');
    expect(service.getCurrentFilters().ingredientsToExclude).toEqual([]);
    expect(service.getCurrentFilters().ingredientsToInclude).toEqual(['salt']);
  });

  it('toggles tags and collections independently and repeatedly', () => {
    service.toggleTagToShow(1);
    service.toggleTagToShow(1);
    service.toggleTagToShow(2);
    service.toggleTagToExclude(1);
    service.toggleCollectionToShow('favorites');
    service.toggleCollectionToShow('favorites');
    service.toggleCollectionToShow('weeknight');

    expect(service.getCurrentFilters()).toMatchObject({
      tagsToShow: [2],
      tagsToExclude: [1],
      collectionsToInclude: ['weeknight'],
    });
  });

  it('updates and clears search while emitting a clear event every time', () => {
    const clear = vi.fn();
    service.clearSearch$.subscribe(clear);

    service.toggleSearch('soup');
    expect(service.getCurrentFilters().search).toBe('soup');

    service.clearSearch();
    service.clearSearch();

    expect(service.getCurrentFilters().search).toBe('');
    expect(clear).toHaveBeenCalledTimes(2);
  });

  it('changes and resets sorting and sorting direction', () => {
    service.toggleSorting(RecipySorting.ByActivePreparationTime);
    service.toggleSortingDirection();

    expect(service.getCurrentFilters()).toMatchObject({
      sorting: RecipySorting.ByActivePreparationTime,
      sortingDirection: RecipySortingDirection.BigToSmall,
    });

    service.toggleSortingDirection();
    expect(service.getCurrentFilters().sortingDirection).toBe(RecipySortingDirection.SmallToBig);

    service.resetSortingToDefault();
    expect(service.getCurrentFilters()).toMatchObject({
      sorting: DEFAULT_SORTING,
      sortingDirection: DEFAULT_SORTING_DIRECTION,
    });
  });

  it('resets all filters and restores widget visibility', () => {
    service.toggleIngredsToshow('tomato');
    service.toggleIngredsToNotshow('salt');
    service.toggleTagToShow(1);
    service.toggleTagToExclude(2);
    service.toggleCollectionToShow('favorites');
    service.toggleSearch('soup');
    service.toggleSorting(RecipySorting.ByTotalPreparationTime);
    service.toggleSortingDirection();
    expect(service.isShowWidget()).toBe(true);

    service.resetFilters();

    expect(service.isShowWidget()).toBe(false);
    expect(service.getCurrentFilters()).toEqual({
      ingredientsToExclude: [],
      ingredientsToInclude: [],
      maxPrepTime: 0,
      tagsToShow: [],
      tagsToExclude: [],
      collectionsToInclude: [],
      search: '',
      sorting: DEFAULT_SORTING,
      sortingDirection: DEFAULT_SORTING_DIRECTION,
    });
  });

  it('exposes read-only signal snapshots rather than writable signals', () => {
    const first = service.getCurrentFilters();

    expect('set' in service.getCurrentFilters).toBe(false);
    expect('update' in service.getCurrentFilters).toBe(false);

    service.toggleIngredsToshow('tomato');
    const second = service.getCurrentFilters();

    expect(second).not.toBe(first);
    expect(first.ingredientsToInclude).toEqual([]);
    expect(second.ingredientsToInclude).toEqual(['tomato']);
  });
});
