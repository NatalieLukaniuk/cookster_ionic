import { TestBed } from '@angular/core/testing';
import { config } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { defaultPrefs, Role } from 'src/app/models/auth.models';
import { RecipySorting, RecipySortingDirection } from 'src/app/models/filters.models';
import { Recipy } from 'src/app/models/recipies.models';
import {
  createDataMappingServiceMock,
  createFiltersServiceMock,
  createNewRecipeFixture,
  createRecipeFixture,
  createRecipiesApiServiceMock,
  createUiServiceMock,
  createUserDataServiceMock,
  createUserFixture,
  makeFilters,
} from 'src/testing/mocks';
import { FiltersService } from '../filters/services/filters.service';
import { DataMappingService } from './data-mapping.service';
import { RecipiesApiService } from './recipies-api.service';
import { RecipiesService } from './recipies.service';
import { UiService } from './ui.service';
import { UserDataService } from './user-data.service';

describe('RecipiesService domain state', () => {
  let service: RecipiesService;
  let api: ReturnType<typeof createRecipiesApiServiceMock>;
  let ui: ReturnType<typeof createUiServiceMock>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;
  let filters: ReturnType<typeof createFiltersServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(() => {
    api = createRecipiesApiServiceMock();
    ui = createUiServiceMock();
    mapping = createDataMappingServiceMock();
    filters = createFiltersServiceMock();
    userData = createUserDataServiceMock();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    TestBed.configureTestingModule({
      providers: [
        RecipiesService,
        { provide: RecipiesApiService, useValue: api },
        { provide: UiService, useValue: ui },
        { provide: DataMappingService, useValue: mapping },
        { provide: FiltersService, useValue: filters },
        { provide: UserDataService, useValue: userData },
      ],
    });
    service = TestBed.inject(RecipiesService);
  });

  it('keeps cached and loaded flags pending, then reverses database entries and marks loaded', () => {
    const first = createRecipeFixture({ id: 'ignored-1', name: 'First' });
    const second = createRecipeFixture({ id: 'ignored-2', name: 'Second' });
    const values: Recipy[][] = [];

    service.loadRecipies().subscribe(value => values.push(value));

    expect(service.getRecipies()).toEqual([]);
    expect(service.getIsRecipiesLoaded()).toBe(false);
    api.recipies$.next({ first, second });
    expect(values).toEqual([[
      { ...second, id: 'second' },
      { ...first, id: 'first' },
    ]]);
    expect(service.getRecipies()).toEqual([
      { ...second, id: 'second' },
      { ...first, id: 'first' },
    ]);
    expect(service.getIsRecipiesLoaded()).toBe(true);
  });

  it('stores a successful empty database and marks it loaded', () => {
    service.loadRecipies().subscribe();
    api.recipies$.next({});
    expect(service.getRecipies()).toEqual([]);
    expect(service.getIsRecipiesLoaded()).toBe(true);
  });

  it('returns an empty result and reports a load rejection without replacing cached recipes', () => {
    const cached = createRecipeFixture({ id: 'cached' });
    service.loadRecipies().subscribe();
    api.recipies$.next({ cached });
    const values: unknown[] = [];

    service.loadRecipies().subscribe(value => values.push(value));
    api.recipies$.error(new Error('offline'));

    expect(values).toEqual([[]]);
    expect(service.getRecipies()).toEqual([cached]);
    expect(service.getIsRecipiesLoaded()).toBe(true);
    expect(ui.setError).toHaveBeenCalledWith('Не вдалось завантажити рецепти з базиoffline');
    expect(ui.setIsLoadingTrue).not.toHaveBeenCalled();
  });

  it('treats a null database response as a failure while preserving the loaded cache', () => {
    const cached = createRecipeFixture({ id: 'cached' });
    service.loadRecipies().subscribe();
    api.recipies$.next({ cached });

    service.loadRecipies().subscribe();
    api.recipies$.next(null);

    expect(service.getRecipies()).toEqual([cached]);
    expect(service.getIsRecipiesLoaded()).toBe(true);
    expect(ui.setError).toHaveBeenCalledWith(expect.stringContaining('Не вдалось завантажити рецепти з бази'));
  });

  it('sends an enriched clone on update and replaces the matching cached ID only on success', () => {
    const duplicateA = createRecipeFixture({ id: 'ignored-a', name: 'A' });
    const duplicateB = createRecipeFixture({ id: 'ignored-b', name: 'B' });
    service.loadRecipies().subscribe();
    api.recipies$.next({ same: duplicateA, other: duplicateB });
    mapping.countRecipyCalorificValue.mockReturnValue(42);
    const update = createRecipeFixture({ id: 'same', name: 'Updated' });
    const results: unknown[] = [];

    service.updateRecipy(update).subscribe(value => results.push(value));

    expect(ui.isLoading()).toBe(true);
    expect(api.updateRecipy).toHaveBeenCalledWith('same', { ...update, calorificValue: 42 });
    expect(api.updateRecipy.mock.calls[0]?.[1]).not.toBe(update);
    expect(service.getRecipies().map(recipe => recipe.name)).toEqual(['B', 'A']);
    api.updateRecipy$.next(update);
    expect(results).toEqual([update]);
    expect(service.getRecipies().map(recipe => recipe.name)).toEqual(['B', 'Updated']);
    expect(ui.isLoading()).toBe(false);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Updated оновлено');
  });

  it('does not insert an updated recipe with an unknown ID', () => {
    const cached = createRecipeFixture({ id: 'cached' });
    service.loadRecipies().subscribe();
    api.recipies$.next({ cached });
    const update = createRecipeFixture({ id: 'missing', name: 'Missing' });

    service.updateRecipy(update).subscribe();
    api.updateRecipy$.next(update);

    expect(service.getRecipies()).toEqual([cached]);
  });

  it('cleans loading and reports update rejection without partially changing state', () => {
    const cached = createRecipeFixture({ id: 'cached', name: 'Cached' });
    service.loadRecipies().subscribe();
    api.recipies$.next({ cached });
    const results: unknown[] = [];

    service.updateRecipy(createRecipeFixture({ id: 'cached', name: 'Changed' }))
      .subscribe(value => results.push(value));
    api.updateRecipy$.error(new Error('write denied'));

    expect(results).toEqual([null]);
    expect(service.getRecipies()).toEqual([cached]);
    expect(ui.isLoading()).toBe(false);
    expect(ui.setError).toHaveBeenCalledWith('Не вдалось оновити рецепт: write denied');
  });

  it('prepends an add only after the generated Firebase ID arrives', () => {
    const cached = createRecipeFixture({ id: 'cached' });
    service.loadRecipies().subscribe();
    api.recipies$.next({ cached });
    const newRecipe = createNewRecipeFixture({ name: 'Added' });
    mapping.countRecipyCalorificValue.mockReturnValue(88);
    const results: unknown[] = [];

    service.addNewRecipy(newRecipe).subscribe(value => results.push(value));

    expect(api.addRecipy).toHaveBeenCalledWith({ ...newRecipe, calorificValue: 88 });
    expect(service.getRecipies()).toEqual([cached]);
    api.addRecipy$.next({ name: 'generated-id' });
    expect(results).toEqual([{ ...newRecipe, calorificValue: 88, id: 'generated-id' }]);
    expect(service.getRecipies()).toEqual([
      { ...newRecipe, calorificValue: 88, id: 'generated-id' },
      cached,
    ]);
    expect(ui.isLoading()).toBe(false);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Added додано в базу');
  });

  it('returns null, cleans loading, and reports add rejection without changing cache', () => {
    const cached = createRecipeFixture({ id: 'cached' });
    service.loadRecipies().subscribe();
    api.recipies$.next({ cached });
    const results: unknown[] = [];

    service.addNewRecipy(createNewRecipeFixture()).subscribe(value => results.push(value));
    api.addRecipy$.error(new Error('add offline'));

    expect(results).toEqual([null]);
    expect(service.getRecipies()).toEqual([cached]);
    expect(ui.isLoading()).toBe(false);
    expect(ui.setError).toHaveBeenCalledWith('Не вдалось зберегти рецепт: add offline');
  });

  it('loads missing ingredients as record values and replaces the previous queue', () => {
    service.loadNewIngredients();
    expect(service.missingIngredients()).toEqual([]);
    api.ingredients$.next({ first: 'Salt', second: 'Pepper' });
    expect(service.missingIngredients()).toEqual(['Salt', 'Pepper']);

    service.loadNewIngredients();
    api.ingredients$.next({ only: 'Sugar' });
    expect(service.missingIngredients()).toEqual(['Sugar']);
  });

  it('exposes an ingredient-load rejection as an unhandled subscription error', async () => {
    const unhandled: unknown[] = [];
    const previousHandler = config.onUnhandledError;
    config.onUnhandledError = error => unhandled.push(error);
    try {
      service.loadNewIngredients();
      api.ingredients$.error(new Error('ingredients offline'));
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(unhandled).toHaveLength(1);
      expect(service.missingIngredients()).toEqual([]);
    } finally {
      config.onUnhandledError = previousHandler;
    }
  });

  it('derives filtered recipes, count, and hidden recipes from all signal dependencies', () => {
    const publicRecipe = createRecipeFixture({ id: 'public', name: 'Public dish' });
    const privateRecipe = createRecipeFixture({
      id: 'private',
      name: 'Private dish',
      notApproved: true,
      author: 'owner@example.com',
    });
    const hiddenRecipe = createRecipeFixture({ id: 'hidden', name: 'Hidden dish' });
    service.loadRecipies().subscribe();
    api.recipies$.next({ publicRecipe, privateRecipe, hiddenRecipe });
    userData.currentUser.set(createUserFixture({
      email: 'viewer@example.com',
      role: Role.User,
      preferences: { ...defaultPrefs, noShowRecipies: ['hiddenRecipe'] },
    }));

    expect(service.recipiesWithFilterEnabled().map(recipe => recipe.id)).toEqual(['publicRecipe']);
    expect(service.recipiesWithFilterEnabledCount()).toBe(1);
    expect(service.hiddenRecipies().map(recipe => recipe.id)).toEqual(['hiddenRecipe']);

    filters.currentFilters.set(makeFilters({ search: 'public' }));
    expect(service.recipiesWithFilterEnabled().map(recipe => recipe.id)).toEqual(['publicRecipe']);
    userData.currentUser.set(createUserFixture({
      email: 'owner@example.com',
      role: Role.User,
      preferences: { ...defaultPrefs, noShowRecipies: ['hiddenRecipe'] },
    }));
    filters.currentFilters.set(makeFilters({ search: 'private' }));
    expect(service.recipiesWithFilterEnabled().map(recipe => recipe.id)).toEqual(['privateRecipe']);
  });

  it('passes collection and calendar dependencies to filtering and exposes random-order mutation', () => {
    const alpha = createRecipeFixture({ id: 'alpha', name: 'Alpha' });
    const beta = createRecipeFixture({ id: 'beta', name: 'Beta' });
    service.loadRecipies().subscribe();
    api.recipies$.next({ alpha, beta });
    userData.currentUser.set(createUserFixture({
      role: Role.User,
      collections: [{ name: 'Dinner', recipies: ['alpha'] }],
      plannedRecipies: [],
    }));
    filters.currentFilters.set(makeFilters({
      collectionsToInclude: ['Dinner'],
      sorting: RecipySorting.ByTotalPreparationTime,
      sortingDirection: RecipySortingDirection.SmallToBig,
    }));

    expect(service.recipiesInRandomOrder().map(recipe => recipe.id)).toEqual(['beta', 'alpha']);
    expect(service.recipiesWithFilterEnabled().map(recipe => recipe.id)).toEqual(['alpha']);
    expect(service.getRecipies().map(recipe => recipe.id)).toEqual(['beta', 'alpha']);
  });
});
