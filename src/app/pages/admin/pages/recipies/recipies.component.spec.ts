import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MeasuringUnit } from 'src/app/models/recipies.models';
import { ProductsService } from 'src/app/services/products.service';
import { RecipiesService } from 'src/app/services/recipies.service';
import { TableService } from '../../services/table.service';
import {
  createIngredientFixture,
  createLongRunScriptMock,
  createProductFixture,
  createProductsServiceMock,
  createRecipeFixture,
  createRecipiesServiceMock,
  createTableServiceMock,
} from 'src/testing/mocks';
import { RecipiesComponent } from './recipies.component';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../services/table.service', () => ({
  TableService: class TableService {},
}));

describe('RecipiesComponent', () => {
  let component: RecipiesComponent;
  let fixture: ComponentFixture<RecipiesComponent>;
  let productsService: ReturnType<typeof createProductsServiceMock>;
  let recipiesService: ReturnType<typeof createRecipiesServiceMock>;
  let tableService: ReturnType<typeof createTableServiceMock>;

  beforeEach(async () => {
    productsService = createProductsServiceMock();
    recipiesService = createRecipiesServiceMock();
    tableService = createTableServiceMock();
    await TestBed.configureTestingModule({
      declarations: [RecipiesComponent],
      providers: [
        { provide: ProductsService, useValue: productsService },
        { provide: RecipiesService, useValue: recipiesService },
        { provide: TableService, useValue: tableService },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    fixture = TestBed.createComponent(RecipiesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('creates the page and builds table data from cached recipes', () => {
    const recipes = [createRecipeFixture({ id: 'recipe-1' })];
    recipiesService.recipies.set(recipes);

    expect(component.$recipies()).toEqual(recipes);
    expect(component.recipiesTableData()).toEqual([]);
    expect(tableService.buildRecipyTable).toHaveBeenLastCalledWith(recipes);
  });

  it('recursively visits the recipe list without writing to either service', async () => {
    const recipes = [
      createRecipeFixture({ id: 'one' }),
      createRecipeFixture({ id: 'two' }),
    ];
    recipiesService.recipies.set(recipes);
    const updateScriptMock = createLongRunScriptMock(component.updateScript.bind(component));
    vi.spyOn(component, 'updateScript').mockImplementation(updateScriptMock);

    component.runUpdate();
    await vi.advanceTimersByTimeAsync(1000);
    expect(updateScriptMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(updateScriptMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(5000);
    expect(updateScriptMock).toHaveBeenCalledTimes(2);
    expect(recipiesService.updateRecipy).not.toHaveBeenCalled();
  });

  it('corrects target measuring-unit ingredients while retaining unrelated ingredients', () => {
    const tablespoon = createIngredientFixture({
      product: 'oil',
      amount: 67,
      defaultUnit: MeasuringUnit.tableSpoon,
    });
    const grams = createIngredientFixture({
      product: 'flour',
      amount: 125,
      defaultUnit: MeasuringUnit.gr,
    });
    productsService.products.set([
      createProductFixture({ id: 'oil', density: 1 }),
      createProductFixture({ id: 'flour', density: 0.6 }),
    ]);
    const recipe = createRecipeFixture({ ingrediends: [tablespoon, grams] });

    const update = component.updateScript(recipe);

    expect(update).not.toBe(recipe);
    expect(update.ingrediends[0]).not.toBe(tablespoon);
    expect(update.ingrediends[0].amount).toBe(67);
    expect(update.ingrediends[1]).toBe(grams);
    expect(update.ingrediends[1].amount).toBe(125);
    expect(recipe.ingrediends[0].amount).toBe(67);
  });

  it('keeps the existing spoon conversion factors and formula behavior', () => {
    expect(component.getAmountInL(MeasuringUnit.l)).toBe(1);
    expect(component.getAmountInL(MeasuringUnit.ml)).toBe(1000);
    expect(component.getAmountInL(MeasuringUnit.tableSpoon)).toBe(67);
    expect(component.getAmountInL(MeasuringUnit.dessertSpoon)).toBe(100);
    expect(component.getAmountInL(MeasuringUnit.teaSpoon)).toBe(203);
    expect(component.getAmountInL(MeasuringUnit.coffeeSpoon)).toBe(405);
    expect(component.getAmountInL(MeasuringUnit.cup)).toBe(5);

    productsService.products.set([createProductFixture({ id: 'oil', density: 2 })]);
    expect(
      component.getFixedValue(
        createIngredientFixture({
          product: 'oil',
          amount: 40,
          defaultUnit: MeasuringUnit.tableSpoon,
        }),
      ),
    ).toBeCloseTo(40);
  });

  it('returns NaN for a density-based correction when the ingredient product is missing', () => {
    productsService.products.set([]);

    const value = component.getFixedValue(
      createIngredientFixture({
        product: 'missing',
        amount: 10,
        defaultUnit: MeasuringUnit.tableSpoon,
      }),
    );

    expect(value).toBeNaN();
  });

  it('does not change ingredients whose units are outside the correction list', () => {
    const ingredient = createIngredientFixture({
      amount: 9,
      defaultUnit: MeasuringUnit.gr,
    });
    const recipe = createRecipeFixture({ ingrediends: [ingredient] });

    expect(component.updateScript(recipe).ingrediends[0]).toBe(ingredient);
  });
});
