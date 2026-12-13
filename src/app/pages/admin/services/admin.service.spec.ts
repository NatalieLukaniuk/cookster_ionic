import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';

import { MeasuringUnit, Product, Recipy } from 'src/app/models/recipies.models';
import { RecipiesService } from 'src/app/services/recipies.service';
import {
  createIngredientFixture,
  createProductFixture,
  createRecipeFixture,
  createRecipiesServiceMock,
} from 'src/testing/mocks';
import { AdminService } from './admin.service';

describe('AdminService density changes', () => {
  let service: AdminService;
  let recipies: ReturnType<typeof createRecipiesServiceMock>;

  beforeEach(() => {
    vi.useFakeTimers();
    recipies = createRecipiesServiceMock();
    TestBed.configureTestingModule({
      providers: [
        AdminService,
        { provide: RecipiesService, useValue: recipies },
      ],
    });
    service = TestBed.inject(AdminService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('recognizes every density-dependent unit and excludes fixed-mass/count units', () => {
    const densityUnits = [
      MeasuringUnit.coffeeSpoon,
      MeasuringUnit.dessertSpoon,
      MeasuringUnit.tableSpoon,
      MeasuringUnit.teaSpoon,
      MeasuringUnit.ml,
      MeasuringUnit.l,
      MeasuringUnit.cup,
      MeasuringUnit.cl,
      MeasuringUnit.us_cup,
      MeasuringUnit.pinch,
    ];
    const fixedUnits = [
      MeasuringUnit.gr,
      MeasuringUnit.kg,
      MeasuringUnit.bunch,
      MeasuringUnit.item,
      MeasuringUnit.none,
      MeasuringUnit.oz,
      MeasuringUnit.lb,
    ];

    densityUnits.forEach(unit => {
      expect(service.getShouldUpdateOnDensityChange(createIngredientFixture({ defaultUnit: unit }))).toBe(true);
    });
    fixedUnits.forEach(unit => {
      expect(service.getShouldUpdateOnDensityChange(createIngredientFixture({ defaultUnit: unit }))).toBe(false);
    });
  });

  it('finds only recipes containing an eligible ingredient for the changed product', () => {
    const product = createProductFixture({ id: 'changed', density: 0.5 });
    const eligible = createRecipeFixture({
      id: 'eligible',
      ingrediends: [
        createIngredientFixture({ product: 'changed', defaultUnit: MeasuringUnit.ml }),
        createIngredientFixture({ product: 'changed', defaultUnit: MeasuringUnit.ml }),
      ],
    });
    const fixed = createRecipeFixture({
      id: 'fixed',
      ingrediends: [createIngredientFixture({ product: 'changed', defaultUnit: MeasuringUnit.gr })],
    });
    const unrelated = createRecipeFixture({
      id: 'unrelated',
      ingrediends: [createIngredientFixture({ product: 'other', defaultUnit: MeasuringUnit.ml })],
    });

    expect(service.getRecipiesWithProductToUpdate([eligible, fixed, unrelated], product)).toEqual([eligible]);
  });

  it('updates each affected recipe once on the four-second schedule and ignores empty/no-change inputs', () => {
    const product = createProductFixture({ id: 'changed', density: 0.5 });
    const first = createRecipeFixture({
      id: 'first',
      ingrediends: [createIngredientFixture({ product: 'changed', defaultUnit: MeasuringUnit.ml })],
    });
    const second = createRecipeFixture({
      id: 'second',
      ingrediends: [createIngredientFixture({ product: 'changed', defaultUnit: MeasuringUnit.ml })],
    });
    const unrelated = createRecipeFixture({
      id: 'unrelated',
      ingrediends: [createIngredientFixture({ product: 'other', defaultUnit: MeasuringUnit.ml })],
    });
    recipies.setRecipies([first, unrelated, second]);

    service.updateRecipiesOnDensityChange(product, 1);

    expect(recipies.updateRecipy).toHaveBeenCalledTimes(0);
    vi.advanceTimersByTime(0);
    expect(recipies.updateRecipy).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(3999);
    expect(recipies.updateRecipy).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(recipies.updateRecipy).toHaveBeenCalledTimes(2);
    expect(recipies.updateRecipy.mock.calls.map(call => call[0].id)).toEqual(['first', 'second']);

    recipies.setRecipies([]);
    service.updateRecipiesOnDensityChange(product, 2);
    vi.runAllTimers();
    expect(recipies.updateRecipy).toHaveBeenCalledTimes(2);
  });

  it('clones a recipe, recalculates only eligible matching ingredients, and preserves unrelated data', () => {
    const product = createProductFixture({ id: 'changed', density: 0.5 });
    const original = createRecipeFixture({
      id: 'clone-target',
      name: 'Keep me',
      ingrediends: [
        createIngredientFixture({ product: 'changed', amount: 100, defaultUnit: MeasuringUnit.ml }),
        createIngredientFixture({ product: 'changed', amount: 25, defaultUnit: MeasuringUnit.gr }),
        createIngredientFixture({ product: 'other', amount: 60, defaultUnit: MeasuringUnit.ml }),
      ],
    });
    recipies.updateRecipy.mockReturnValue(of(original));

    service.updateRecipy(original, product, 1);

    const persisted = recipies.updateRecipy.mock.calls[0]?.[0] as Recipy;
    expect(persisted).not.toBe(original);
    expect(persisted.ingrediends[0]?.amount).toBeCloseTo(200, 10);
    expect(persisted.ingrediends[1]).toEqual(original.ingrediends[1]);
    expect(persisted.ingrediends[2]).toEqual(original.ingrediends[2]);
    expect(persisted.name).toBe(original.name);
    expect(original.ingrediends[0]?.amount).toBe(100);
    expect(recipies.updateRecipy).toHaveBeenCalledTimes(1);
  });

  it('does not mutate or persist a recipe when no ingredient is density eligible', () => {
    const product: Product = createProductFixture({ id: 'changed', density: 0.5 });
    const original = createRecipeFixture({
      ingrediends: [createIngredientFixture({ product: 'changed', amount: 20, defaultUnit: MeasuringUnit.gr })],
    });
    const before = structuredClone(original);

    service.updateRecipy(original, product, 2);

    expect(original).toEqual(before);
    expect(recipies.updateRecipy).toHaveBeenCalledTimes(1);
    expect(recipies.updateRecipy.mock.calls[0]?.[0]).not.toBe(original);
  });
});
