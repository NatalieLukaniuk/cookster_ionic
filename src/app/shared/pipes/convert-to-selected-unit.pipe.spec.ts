import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { MeasuringUnit } from 'src/app/models/recipies.models';
import { ProductsService } from 'src/app/services/products.service';
import { createProductFixture, createProductsServiceMock } from 'src/testing/mocks';
import { ConvertToSelectedUnitPipe } from './convert-to-selected-unit.pipe';

describe('ConvertToSelectedUnitPipe', () => {
  let pipe: ConvertToSelectedUnitPipe;
  let productsService: ReturnType<typeof createProductsServiceMock>;

  beforeEach(() => {
    productsService = createProductsServiceMock();
    productsService.products.set([
      createProductFixture({
        id: 'flour',
        name: 'Flour',
        density: 0.5,
        grInOneItem: 25,
      }),
      createProductFixture({
        id: 'density-missing',
        name: 'No density',
        density: 0,
      }),
    ]);
    TestBed.configureTestingModule({
      providers: [{ provide: ProductsService, useValue: productsService }],
    });
    TestBed.runInInjectionContext(() => {
      pipe = new ConvertToSelectedUnitPipe();
    });
  });

  it('uses a known product density for volume conversion', () => {
    expect(pipe.transform(100, 'flour', MeasuringUnit.ml)).toBe(200_000);
    expect(pipe.transform(100, 'flour', MeasuringUnit.cup)).toBe(1000);
  });

  it('preserves direct gram conversion and product-independent unit conversion', () => {
    expect(pipe.transform(125, 'unknown', MeasuringUnit.gr)).toBe(125);
    expect(pipe.transform(2500, 'unknown', MeasuringUnit.kg)).toBe(2.5);
    expect(pipe.transform(40, 'unknown', MeasuringUnit.bunch)).toBe(1);
  });

  it('characterizes unknown products with missing density as infinity for volume', () => {
    expect(pipe.transform(100, 'unknown', MeasuringUnit.l)).toBe(Number.POSITIVE_INFINITY);
    expect(pipe.transform(100, 'density-missing', MeasuringUnit.l)).toBe(Number.POSITIVE_INFINITY);
  });

  it('uses known item weight and characterizes missing item weight as infinity', () => {
    expect(pipe.transform(100, 'flour', MeasuringUnit.item)).toBe(4);
    expect(pipe.transform(100, 'unknown', MeasuringUnit.item)).toBe(Number.POSITIVE_INFINITY);
  });

  it('preserves zero amounts for valid units and NaN for zero divided by missing density', () => {
    expect(pipe.transform(0, 'flour', MeasuringUnit.gr)).toBe(0);
    expect(pipe.transform(0, 'flour', MeasuringUnit.cup)).toBe(0);
    expect(pipe.transform(0, 'unknown', MeasuringUnit.cup)).toBe(Number.NaN);
  });

  it('returns zero for the unsupported none unit and falls through for invalid unit values', () => {
    expect(pipe.transform(100, 'flour', MeasuringUnit.none)).toBe(0);
    expect(pipe.transform(100, 'flour', 999 as MeasuringUnit)).toBe(0);
  });

  it('is pure across repeated calls with unchanged product state', () => {
    const snapshot = structuredClone(productsService.products());

    const first = pipe.transform(60, 'flour', MeasuringUnit.tableSpoon);
    const second = pipe.transform(60, 'flour', MeasuringUnit.tableSpoon);

    expect(first).toBe(second);
    expect(first).toBe(8040);
    expect(productsService.products()).toEqual(snapshot);
  });
});
