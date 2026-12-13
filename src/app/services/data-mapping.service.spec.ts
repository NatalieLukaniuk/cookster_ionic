/* tslint:disable:no-unused-variable */

import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { MeasuringUnit, ProductType } from 'src/app/models/recipies.models';
import {
  createIngredientFixture,
  createProductFixture,
  createProductsServiceMock,
} from 'src/testing/mocks';
import { DataMappingService } from './data-mapping.service';
import { ProductsService } from './products.service';

describe('DataMappingService characterization', () => {
  let service: DataMappingService;
  let products: ReturnType<typeof createProductsServiceMock>;

  beforeEach(() => {
    products = createProductsServiceMock();
    TestBed.configureTestingModule({
      providers: [
        DataMappingService,
        { provide: ProductsService, useValue: products },
      ],
    });
    service = TestBed.inject(DataMappingService);
  });

  it('maps known products and ingredients and preserves current missing fallbacks', () => {
    const flour = createProductFixture({
      id: 'flour',
      name: 'Flour',
      defaultUnit: MeasuringUnit.cup,
    });
    products.products.set([flour]);

    expect(service.getProductNameById('flour')).toBe('Flour');
    expect(service.getIngredientText(createIngredientFixture({ product: 'flour' }))).toBe('Flour');
    expect(service.getProductIdByName('FLOUR')).toBe('flour');
    expect(service.getProductById('flour')).toBe(flour);
    expect(service.getDefaultMU('flour')).toBe(MeasuringUnit.cup);
    expect(service.getIsIngredientInDB('flour')).toBe(flour);

    expect(service.getProductNameById('missing')).toBe('');
    expect(service.getIngredientText(createIngredientFixture({ product: 'missing' }))).toBe('');
    expect(service.getProductIdByName('missing')).toBe('');
    expect(service.getProductById('missing')).toBeUndefined();
    expect(service.getDefaultMU('missing')).toBe(MeasuringUnit.gr);
    expect(service.getIsIngredientInDB('missing')).toBeUndefined();
  });

  it('uses live product signal values after initialization', () => {
    expect(service.getProductNameById('later')).toBe('');
    products.products.set([createProductFixture({ id: 'later', name: 'Later' })]);
    expect(service.getProductNameById('later')).toBe('Later');
  });

  it('includes only calorie-bearing, applicable ingredients in the portion coefficient', () => {
    products.products.set([
      createProductFixture({ id: 'solid', calories: 20, sizeChangeCoef: 2 }),
      createProductFixture({ id: 'water', calories: 100, type: ProductType.fluid }),
      createProductFixture({ id: 'spice', calories: 5 }),
    ]);
    const ingredients = [
      createIngredientFixture({ product: 'solid', amount: 50 }),
      createIngredientFixture({ product: 'water', amount: 100 }),
      createIngredientFixture({ product: 'spice', amount: 100 }),
      createIngredientFixture({ product: 'missing', amount: 1000 }),
    ];

    expect(service.getCoeficient(ingredients, 4, 50, false)).toBe(2);
    expect(service.getCoeficient(ingredients, 4, 50, true)).toBe(1);
  });

  it('preserves zero, negative, infinite, and zero-denominator coefficient boundaries', () => {
    products.products.set([createProductFixture({ id: 'solid', calories: 20, sizeChangeCoef: 0 })]);
    const ingredient = createIngredientFixture({ product: 'solid', amount: 10 });

    expect(service.getCoeficient([ingredient], 2, 100, false)).toBe(Infinity);
    expect(service.getCoeficient([ingredient], -2, 100, false)).toBe(-Infinity);
    products.products.set([createProductFixture({ id: 'solid', calories: 20, sizeChangeCoef: -1 })]);
    expect(service.getCoeficient([ingredient], 2, 100, false)).toBe(-20);
    expect(service.getCoeficient([], 0, 100, false)).toBeNaN();
  });

  it('throws for a missing product coefficient and ingredient type because it uses assertions', () => {
    expect(() => service.getAmountChangeCoef('missing')).toThrow();
    expect(() => service.getIngredientType('missing')).toThrow();
  });

  it('converts supported units with product density and item mass', () => {
    products.products.set([
      createProductFixture({ id: 'milk', density: 1000, type: ProductType.fluid }),
      createProductFixture({ id: 'egg', grInOneItem: 50 }),
    ]);

    expect(service.transformToGr('milk', 2, MeasuringUnit.ml)).toBe(2);
    expect(service.transformToGr('milk', 1, MeasuringUnit.l)).toBe(1000);
    expect(service.transformToGr('milk', 3, MeasuringUnit.kg)).toBe(3000);
    expect(service.transformToGr('egg', 3, MeasuringUnit.item)).toBe(150);
    expect(service.transformToGr('missing', 7, MeasuringUnit.gr)).toBe(7);
    expect(service.transformToGr('missing', 7, MeasuringUnit.none)).toBe(0);
  });

  it('preserves invalid density and quantity conversion results', () => {
    products.products.set([
      createProductFixture({ id: 'zero-density', density: 0 }),
      createProductFixture({ id: 'invalid-density', density: Number.NaN }),
      createProductFixture({ id: 'no-item-mass' }),
    ]);

    expect(service.transformToGr('zero-density', 5, MeasuringUnit.ml)).toBe(0);
    expect(service.transformToGr('invalid-density', 5, MeasuringUnit.ml)).toBeNaN();
    expect(service.transformToGr('no-item-mass', 2, MeasuringUnit.item)).toBe(0);
    expect(service.transformToGr('missing', 2, MeasuringUnit.item)).toBe(0);
    expect(service.transformToGr('no-item-mass', -2, MeasuringUnit.item)).toBe(-0);
  });

  it('calculates weighted calorific value, total calories, and empty totals', () => {
    products.products.set([
      createProductFixture({ id: 'low', calories: 100 }),
      createProductFixture({ id: 'high', calories: 400 }),
    ]);
    const ingredients = [
      createIngredientFixture({ product: 'low', amount: 100 }),
      createIngredientFixture({ product: 'high', amount: 300 }),
    ];

    expect(service.countRecipyCalorificValue(ingredients)).toBe(325);
    expect(service.countRecipyTotalCalories(ingredients)).toBe(1300);
    expect(service.countRecipyCalorificValue([])).toBeNaN();
    expect(service.countRecipyTotalCalories([])).toBe(0);
  });

  it('throws when calorie lookup cannot find an ingredient product', () => {
    const missing = [createIngredientFixture({ product: 'missing' })];
    expect(() => service.countRecipyCalorificValue(missing)).toThrow();
    expect(() => service.countRecipyTotalCalories(missing)).toThrow();
  });

  it('exposes current liquid inclusion behavior and unknown-product fallbacks', () => {
    products.products.set([
      createProductFixture({ id: 'water', calories: 50, type: ProductType.fluid }),
      createProductFixture({ id: 'low', calories: 10 }),
    ]);

    expect(service.getIsIngredientIncludedInAmountCalculation(
      createIngredientFixture({ product: 'water' }), false,
    )).toBe(false);
    expect(service.getIsIngredientIncludedInAmountCalculation(
      createIngredientFixture({ product: 'water' }), true,
    )).toBe(true);
    expect(service.getIsIngredientIncludedInAmountCalculation(
      createIngredientFixture({ product: 'low' }), false,
    )).toBe(false);
    expect(service.getIsIngredientIncludedInAmountCalculation(
      createIngredientFixture({ product: 'missing' }), false,
    )).toBe(false);
  });
});
