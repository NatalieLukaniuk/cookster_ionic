import { describe, expect, it } from 'vitest';

import { DishType, Ingredient, MeasuringUnit, ProductType } from 'src/app/models/recipies.models';
import { decimalCases, makeIngredient, makeProduct, makeRecipy } from 'src/testing/mocks';
import {
  LbToGr,
  NormalizeDisplayedAmount,
  NormalizeDisplayedAmountGetNumber,
  OZToGr,
  bunchToGr,
  coffeeSpoonsToGr,
  convertAmountToSelectedUnit,
  convertAmountToSelectedUnitRawData,
  dessertSpoonsToGr,
  getActivePreparationTime,
  getAmountInL,
  getCalorificValue,
  getDefaultMeasuringUnit,
  getDensity,
  getGrPerItem,
  getIngredientText,
  getIngrCalories,
  getNiceDecimal,
  getNiceDecimalHalvesOnly,
  getNiceDecimalNumber,
  getPassivePreparationTime,
  getPreparationTime,
  getProductById,
  getProductIdByName,
  getProductText,
  getRecipyBelongsTo,
  getRecipyCreatedOn,
  getRecipyNameById,
  getUnitText,
  glassToGr,
  grToBunch,
  grToCoffeeSpoons,
  grToDessertSpoons,
  grToGlass,
  grToItems,
  grToKg,
  grToLb,
  grToLiter,
  grToMl,
  grToOZ,
  grToPinch,
  grToTableSpoons,
  grToTeaSpoons,
  isDrinkOrSoup,
  isIngrIncludedInAmountCalculation,
  isLiquid,
  itemsToGr,
  kgToGR,
  literToGr,
  literToMl,
  mlToGr,
  mlToL,
  normalizeDecimal,
  normalizeDecimalNumber,
  pinchToGr,
  roundToNoDecimals,
  roundToNoDecimalsNumber,
  tableSpoonsToGr,
  teaSpoonsToGr,
  transformToGr,
  transformToGrRawData,
} from './recipy.utils';

describe('recipe and product lookup utilities', () => {
  const flour = makeProduct({ id: 'flour', name: 'Flour', density: 0.6, defaultUnit: MeasuringUnit.cup, grInOneItem: 25, calories: 340 });
  const water = makeProduct({ id: 'water', name: 'Water', density: 1, defaultUnit: MeasuringUnit.ml, type: ProductType.fluid, calories: 0 });
  const products = [flour, water];
  const ingredient = makeIngredient({ product: flour.id });

  it('uses clone ownership and creation timestamps when present', () => {
    const original = makeRecipy({ author: 'author', createdOn: 100 });
    const cloned = makeRecipy({ author: 'author', createdOn: 100, clonedBy: 'editor', clonedOn: 200 });

    expect(getRecipyBelongsTo(original)).toBe('author');
    expect(getRecipyBelongsTo(cloned)).toBe('editor');
    expect(getRecipyCreatedOn(original)).toBe(100);
    expect(getRecipyCreatedOn(cloned)).toBe(200);
  });

  it('looks products up by id and case-insensitive name', () => {
    expect(getIngredientText(ingredient, products)).toBe('Flour');
    expect(getProductText('water', products)).toBe('Water');
    expect(getProductIdByName('fLoUr', products)).toBe('flour');
    expect(getProductById('flour', products)).toBe(flour);
    expect(getDefaultMeasuringUnit('flour', products)).toBe(MeasuringUnit.cup);
    expect(getDensity('flour', products)).toBe(0.6);
    expect(getGrPerItem('flour', products)).toBe(25);
    expect(getRecipyNameById([makeRecipy({ id: 'recipe-a', name: 'Soup' })], 'recipe-a')).toBe('Soup');
    expect(getUnitText(MeasuringUnit.kg)).toBe('кг');
  });

  it('preserves current empty and default results for missing lookups', () => {
    expect(getIngredientText(makeIngredient({ product: 'missing' }), products)).toBe('');
    expect(getProductText('missing', products)).toBe('');
    expect(getProductIdByName('missing', products)).toBe('');
    expect(getProductById('missing', products)).toBeUndefined();
    expect(getDefaultMeasuringUnit('missing', products)).toBe(MeasuringUnit.gr);
    expect(getDensity('missing', products)).toBe(0);
    expect(getGrPerItem('missing', products)).toBe(0);
    expect(() => getRecipyNameById([], 'missing')).toThrow(TypeError);
  });
});

describe('recipe calorie and product classification utilities', () => {
  const solid = makeProduct({ id: 'solid', calories: 11, type: ProductType.hardItem });
  const threshold = makeProduct({ id: 'threshold', calories: 10 });
  const fluid = makeProduct({ id: 'fluid', calories: 11, type: ProductType.fluid });
  const products = [solid, threshold, fluid];

  it('returns calories from product lookup and preserves missing-product behavior', () => {
    expect(getIngrCalories(makeIngredient({ product: 'solid' }), products)).toBe(11);
    expect(getIngrCalories(makeIngredient({ product: 'missing' }), products)).toBe(0);
    expect(getCalorificValue(makeIngredient({ product: 'fluid' }), products)).toBe(11);
    expect(() => getCalorificValue(makeIngredient({ product: 'missing' }), products)).toThrow(TypeError);
  });

  it('characterizes calorie totals, threshold, and fluid inclusion rules', () => {
    const ingredients = ['solid', 'threshold', 'fluid'].map(product => makeIngredient({ product }));
    expect(ingredients.reduce((total, item) => total + getIngrCalories(item, products), 0)).toBe(32);
    expect(isIngrIncludedInAmountCalculation(ingredients[0], products, false)).toBe(true);
    expect(isIngrIncludedInAmountCalculation(ingredients[1], products, false)).toBe(false);
    expect(isIngrIncludedInAmountCalculation(ingredients[2], products, false)).toBe(false);
    expect(isIngrIncludedInAmountCalculation(ingredients[2], products, true)).toBe(true);
  });

  it('classifies fluids and drink-or-soup recipes', () => {
    expect(isLiquid(makeIngredient({ product: 'fluid' }), products)).toBe(true);
    expect(isLiquid(makeIngredient({ product: 'solid' }), products)).toBe(false);
    expect(isLiquid(makeIngredient({ product: 'missing' }), products)).toBe(false);
    expect(isDrinkOrSoup(makeRecipy({ type: [DishType.напій] }))).toBe(true);
    expect(isDrinkOrSoup(makeRecipy({ type: [DishType['перші страви']] }))).toBe(true);
    expect(isDrinkOrSoup(makeRecipy({ type: [DishType.десерти] }))).toBe(false);
  });
});

describe('unit conversion primitives', () => {
  it.each(decimalCases)('scales $label values through gram and kilogram conversion', ({ value }) => {
    expect(grToKg(value)).toBe(value / 1000);
    expect(kgToGR(value)).toBe(value * 1000);
  });

  it('characterizes direct weight, bunch, and item conversions', () => {
    expect(grToOZ(283.5)).toBeCloseTo(10);
    expect(OZToGr(10)).toBeCloseTo(283.5);
    expect(grToLb(453.6)).toBeCloseTo(1);
    expect(LbToGr(2)).toBeCloseTo(907.2);
    expect(grToBunch(100)).toBe(2.5);
    expect(bunchToGr(-2)).toBe(-80);
    expect(grToItems(75, 25)).toBe(3);
    expect(itemsToGr(-2, 25)).toBe(-50);
  });

  it('characterizes density-based liter, milliliter, and spoon conversions', () => {
    expect(grToLiter(500, 1000)).toBe(0.5);
    expect(literToGr(0.5, 1000)).toBe(500);
    expect(literToMl(0.5)).toBe(500);
    expect(mlToL(500)).toBe(0.5);
    expect(grToMl(500, 1000)).toBe(500);
    expect(mlToGr(500, 1000)).toBe(500);
    expect(grToTableSpoons(90, 1000)).toBeCloseTo(5);
    expect(tableSpoonsToGr(5, 1000)).toBe(90);
    expect(grToDessertSpoons(50, 1000)).toBe(5);
    expect(dessertSpoonsToGr(5, 1000)).toBe(50);
    expect(grToTeaSpoons(25, 1000)).toBe(5);
    expect(teaSpoonsToGr(5, 1000)).toBe(25);
    expect(grToCoffeeSpoons(12.5, 1000)).toBe(5);
    expect(coffeeSpoonsToGr(5, 1000)).toBe(12.5);
    expect(grToGlass(100, 1000)).toBe(0.5);
    expect(glassToGr(0.5, 1000)).toBe(100);
  });

  it('characterizes cup, pinch, zero, negative, and invalid-density edge cases', () => {
    expect(grToPinch(100, 1)).toBe(920_000);
    expect(pinchToGr(23, 1)).toBeCloseTo(0.0025);
    expect(grToLiter(0, 0)).toBeNaN();
    expect(grToLiter(1, 0)).toBe(Infinity);
    expect(grToLiter(-1, 0)).toBe(-Infinity);
    expect(grToItems(0, 0)).toBeNaN();
    expect(grToItems(1, 0)).toBe(Infinity);
    expect(itemsToGr(-2, 0)).toBe(-0);
  });
});

describe('selected-unit and reverse conversion utilities', () => {
  const product = makeProduct({ id: 'product', density: 2, grInOneItem: 50 });
  const products = [product];

  it.each([
    [MeasuringUnit.gr, 100],
    [MeasuringUnit.kg, 0.1],
    [MeasuringUnit.l, 50],
    [MeasuringUnit.ml, 50_000],
    [MeasuringUnit.tableSpoon, 3_350],
    [MeasuringUnit.dessertSpoon, 5_000],
    [MeasuringUnit.teaSpoon, 10_150],
    [MeasuringUnit.coffeeSpoon, 20_250],
    [MeasuringUnit.cup, 250],
    [MeasuringUnit.cl, 5_000],
    [MeasuringUnit.us_cup, 200],
    [MeasuringUnit.pinch, 460_000],
    [MeasuringUnit.bunch, 2.5],
    [MeasuringUnit.item, 2],
    [MeasuringUnit.oz, 100 / 28.35],
    [MeasuringUnit.lb, 100 / 453.6],
  ] as const)('converts grams to unit %s with current factors', (unit, expected) => {
    expect(convertAmountToSelectedUnit(100, unit, product.id, products)).toBeCloseTo(expected);
  });

  it.each([
    [MeasuringUnit.gr, 100],
    [MeasuringUnit.kg, 100_000],
    [MeasuringUnit.l, 200],
    [MeasuringUnit.ml, 0.2],
    [MeasuringUnit.tableSpoon, 2.9850746268656714],
    [MeasuringUnit.dessertSpoon, 2],
    [MeasuringUnit.teaSpoon, 0.9852216748768473],
    [MeasuringUnit.coffeeSpoon, 0.49382716049382713],
    [MeasuringUnit.cup, 40],
    [MeasuringUnit.cl, 2],
    [MeasuringUnit.us_cup, 50],
    [MeasuringUnit.pinch, 0.021739130434782608],
    [MeasuringUnit.bunch, 4_000],
    [MeasuringUnit.item, 5_000],
    [MeasuringUnit.oz, 2_835],
    [MeasuringUnit.lb, 45_360],
  ] as const)('converts unit %s back to grams with current factors', (unit, expected) => {
    expect(transformToGr(product.id, 100, unit, products)).toBeCloseTo(expected);
  });

  it('round-trips supported raw-density conversions while raw items remain unsupported', () => {
    for (const unit of [MeasuringUnit.gr, MeasuringUnit.kg, MeasuringUnit.l, MeasuringUnit.ml, MeasuringUnit.tableSpoon, MeasuringUnit.cup, MeasuringUnit.pinch, MeasuringUnit.bunch, MeasuringUnit.oz, MeasuringUnit.lb]) {
      const displayed = convertAmountToSelectedUnitRawData(100, unit, 2);
      expect(transformToGrRawData(displayed, unit, 2)).toBeCloseTo(100, 10);
    }
    expect(convertAmountToSelectedUnitRawData(100, MeasuringUnit.item, 2)).toBe(0);
    expect(transformToGrRawData(100, MeasuringUnit.item, 2)).toBe(0);
  });

  it('preserves division behavior for missing density and zero item weight', () => {
    const missing = [] as ReturnType<typeof makeProduct>[];
    expect(convertAmountToSelectedUnit(1, MeasuringUnit.l, 'missing', missing)).toBe(Infinity);
    expect(convertAmountToSelectedUnit(-1, MeasuringUnit.l, 'missing', missing)).toBe(-Infinity);
    expect(convertAmountToSelectedUnit(0, MeasuringUnit.l, 'missing', missing)).toBeNaN();
    expect(convertAmountToSelectedUnit(1, MeasuringUnit.item, 'missing', missing)).toBe(Infinity);
    expect(transformToGr('missing', 10, MeasuringUnit.l, missing)).toBe(0);
    expect(transformToGr('missing', 10, MeasuringUnit.item, missing)).toBe(0);
  });

  it.each([
    [MeasuringUnit.l, 1],
    [MeasuringUnit.ml, 1000],
    [MeasuringUnit.tableSpoon, 67],
    [MeasuringUnit.dessertSpoon, 100],
    [MeasuringUnit.teaSpoon, 203],
    [MeasuringUnit.coffeeSpoon, 405],
    [MeasuringUnit.cup, 5],
    [MeasuringUnit.cl, 100],
    [MeasuringUnit.us_cup, 4],
    [MeasuringUnit.none, 1],
  ] as const)('maps unit %s to its liters factor', (unit, expected) => {
    expect(getAmountInL(unit)).toBe(expected);
  });
});

describe('display amount rounding and normalization', () => {
  it.each([
    [0, '1'],
    [0.49, '1'],
    [0.5, '1'],
    [1.49, '1'],
    [1.5, '2'],
    [-2, '1'],
  ])('rounds %s to current no-decimal display %s', (amount, expected) => {
    expect(roundToNoDecimals(amount)).toBe(expected);
    expect(roundToNoDecimalsNumber(amount)).toBe(Number(expected));
  });

  it.each([
    [1.24, 1, '1.2'],
    [1.25, 1, '1.25'],
    [1.26, 1, '1.3'],
    [1.251, 2, '1.25'],
  ])('normalizes %s to %s places as %s', (amount, places, expected) => {
    expect(normalizeDecimal(amount, places)).toBe(expected);
    expect(normalizeDecimalNumber(amount, places)).toBe(Number(expected));
  });

  it.each([
    [0.124, '&#188;'],
    [0.125, '&#188;'],
    [0.275, '&#8531;'],
    [0.4, '&#189;'],
    [0.55, '&#8532;'],
    [0.675, '&#190;'],
    [0.875, '1'],
    [1.25, '1 &#188;'],
    [1.5, '1 &#189;'],
    [2, '2'],
  ])('maps fraction boundary %s to %s', (amount, expected) => {
    expect(getNiceDecimal(amount)).toBe(expected);
  });

  it.each([
    [0.124, 0.25],
    [0.125, 0.25],
    [0.275, 0.3],
    [0.4, 0.5],
    [0.55, 0.6],
    [0.675, 0.75],
    [0.875, 1],
    [1.25, 1.25],
  ])('maps numeric fraction boundary %s to %s', (amount, expected) => {
    expect(getNiceDecimalNumber(amount)).toBeCloseTo(expected);
  });

  it.each([
    [0.1, '&#189;'],
    [0.29, '&#189;'],
    [0.3, '&#189;'],
    [0.69, '&#189;'],
    [0.7, '1'],
    [1.2, '1'],
    [1.3, '1 &#189;'],
    [1.7, '2'],
  ])('normalizes halves-only boundary %s to %s', (amount, expected) => {
    expect(getNiceDecimalHalvesOnly(amount)).toBe(expected);
  });

  it.each([
    [MeasuringUnit.bunch, '1 &#189;', 1.5],
    [MeasuringUnit.coffeeSpoon, '1 &#189;', 1.5],
    [MeasuringUnit.cup, '1.5', 1.5],
    [MeasuringUnit.dessertSpoon, '1 &#189;', 1.5],
    [MeasuringUnit.gr, '2', 2],
    [MeasuringUnit.item, '1 &#189;', 1.5],
    [MeasuringUnit.kg, '1.5', 1.5],
    [MeasuringUnit.l, '1.5', 1.5],
    [MeasuringUnit.ml, '2', 2],
    [MeasuringUnit.pinch, '2', 2],
    [MeasuringUnit.tableSpoon, '1 &#189;', 1.5],
    [MeasuringUnit.teaSpoon, '1 &#189;', 1.5],
    [MeasuringUnit.us_cup, '1.5', 1.5],
    [MeasuringUnit.cl, '1.5', 1.5],
    [MeasuringUnit.lb, '1.5', 1.5],
    [MeasuringUnit.oz, '1.5', 1.5],
    [MeasuringUnit.none, '0', 0],
  ] as const)('formats amount for unit %s', (unit, text, numeric) => {
    expect(NormalizeDisplayedAmount(1.5, unit)).toBe(text);
    expect(NormalizeDisplayedAmountGetNumber(1.5, unit)).toBe(numeric);
  });
});

describe('preparation time totals', () => {
  const recipe = makeRecipy({
    steps: [
      { description: 'Prepare', timeActive: 10, timePassive: 2 },
      { description: 'Bake', timeActive: 5, timePassive: 30 },
      { description: 'String values', timeActive: '3' as unknown as number, timePassive: '7' as unknown as number },
    ],
  });

  it('coerces values while summing active and passive times', () => {
    expect(getActivePreparationTime(recipe)).toBe(18);
    expect(getPassivePreparationTime(recipe)).toBe(39);
    expect(getPreparationTime(recipe)).toBe(57);
  });

  it('returns zero for recipes with no steps', () => {
    const emptyRecipe = makeRecipy({ steps: [] });
    expect(getActivePreparationTime(emptyRecipe)).toBe(0);
    expect(getPassivePreparationTime(emptyRecipe)).toBe(0);
    expect(getPreparationTime(emptyRecipe)).toBe(0);
  });
});
