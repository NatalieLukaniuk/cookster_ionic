/* tslint:disable:no-unused-variable */

import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  ActionSheetController: class ActionSheetController {},
  ToastController: class ToastController {},
  ModalController: class ModalController {},
}));

import { DishType, MeasuringUnit, ProductType } from 'src/app/models/recipies.models';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { DialogsService, ModalType } from 'src/app/services/dialogs.service';
import {
  createDataMappingServiceMock,
  createDialogsServiceMock,
  createIngredientFixture,
  createProductFixture,
  createRecipeFixture,
} from 'src/testing/mocks';
import { TableService } from './table.service';

interface DialogActionCell {
  action: () => Promise<unknown>;
  title: string;
}

describe('TableService characterization', () => {
  function setup() {
    const dialogs = createDialogsServiceMock();
    const dataMapping = createDataMappingServiceMock();

    TestBed.configureTestingModule({
      providers: [
        TableService,
        { provide: DialogsService, useValue: dialogs },
        { provide: DataMappingService, useValue: dataMapping },
      ],
    });

    return {
      service: TestBed.inject(TableService),
      dialogs,
      dataMapping,
    };
  }

  beforeEach(() => TestBed.resetTestingModule());

  it('builds generic tables from key and value iteration order', () => {
    const { service } = setup();
    const rows: Record<string, string | number>[] = [
      { name: 'A', count: 2 },
      { name: 'B', count: 0 },
    ];

    expect(service.buildTable(rows)).toEqual([
      ['name', 'count'],
      ['A', 2],
      ['B', 0],
    ]);
  });

  it('returns an empty generic table for empty cached data', () => {
    const { service } = setup();

    expect(service.buildTable([])).toEqual([]);
  });

  it('maps recipe values, display labels, dates, dish types, and ingredients', () => {
    const { service, dataMapping } = setup();
    dataMapping.getIngredientText
      .mockReturnValueOnce('Flour, 100 g')
      .mockReturnValueOnce('Milk, 20 ml');
    const ingredients = [
      createIngredientFixture({ product: 'flour' }),
      createIngredientFixture({ product: 'milk', amount: 20 }),
    ];
    const recipy = createRecipeFixture({
      id: 'recipe-8',
      name: 'Pancakes',
      calorificValue: 123.6,
      author: 'Chef',
      createdOn: Date.UTC(2024, 1, 29, 12),
      isSplitIntoGroups: true,
      type: [DishType.десерти, DishType.сніданок],
      ingrediends: ingredients,
      isCheckedAndApproved: true,
      portionSize: 250,
    });

    const table = service.buildRecipyTable([recipy]);

    expect(table[0]).toEqual([
      'Назва', 'id', 'ккал/100гр', 'автор', 'створений',
      'розділений на групи', 'тип', 'інгридієнти', 'перевірений',
      'розмір порції', 'інформація', 'Перегляд', 'Редагування',
    ]);
    expect(table[1].slice(0, 10)).toEqual([
      'Pancakes',
      'recipe-8',
      124,
      'Chef',
      'Feb 29th 2024',
      true,
      ['десерти', 'сніданок'],
      ['Flour, 100 g', 'Milk, 20 ml'],
      true,
      250,
    ]);
    expect(dataMapping.getIngredientText).toHaveBeenNthCalledWith(1, ingredients[0]);
    expect(dataMapping.getIngredientText).toHaveBeenNthCalledWith(2, ingredients[1]);
  });

  it('preserves the zero/fractional calorific and missing-ingredient fallbacks', () => {
    const { service, dataMapping } = setup();
    dataMapping.getIngredientText.mockReturnValue('');
    const noCalories = createRecipeFixture({ id: 'none', calorificValue: 0 });
    const fractionalCalories = createRecipeFixture({ id: 'fraction', calorificValue: 2.49 });

    const table = service.buildRecipyTable([noCalories, fractionalCalories]);

    expect(table[1][2]).toBe('-');
    expect(table[1][7]).toEqual(['']);
    expect(table[2][2]).toBe(2);
  });

  it('keeps recipe dialog actions lazy and forwards the modal role and recipe data', async () => {
    const { service, dialogs } = setup();
    const table = service.buildRecipyTable([createRecipeFixture({ id: 'recipe-action' })]);
    const view = table[1][10] as DialogActionCell;
    const edit = table[1][11] as DialogActionCell;

    expect(dialogs.openModal).not.toHaveBeenCalled();
    expect(view.title).toBe('view');
    expect(edit.title).toBe('edit');

    await view.action();
    await edit.action();

    expect(dialogs.openModal).toHaveBeenNthCalledWith(1, ModalType.ViewRecipy, {
      recipyId: 'recipe-action',
    });
    expect(dialogs.openModal).toHaveBeenNthCalledWith(2, ModalType.EditRecipy, {
      recipyId: 'recipe-action',
    });
  });

  it('returns only the recipe and product headers for empty datasets', () => {
    const { service } = setup();

    const recipes = service.buildRecipyTable([]);
    const products = service.buildProductsTable([]);

    expect(recipes).toHaveLength(1);
    expect(products).toEqual([
      [
        'Назва', 'id', 'ккал/100гр', 'density', 'unit', 'type', 'grInOneItem',
      ],
    ]);
  });

  it('maps the product column values and preserves missing optional item mass', () => {
    const { service } = setup();
    const complete = createProductFixture({
      id: 'milk',
      name: 'Milk',
      calories: 42,
      density: 1.03,
      defaultUnit: MeasuringUnit.ml,
      type: ProductType.fluid,
      grInOneItem: 250,
    });
    const missingMass = createProductFixture({
      id: 'flour',
      name: 'Flour',
      grInOneItem: undefined,
    });

    const table = service.buildProductsTable([complete, missingMass]);

    expect(table[1]).toEqual([
      'Milk', 'milk', 42, 1.03, MeasuringUnit.ml, ProductType.fluid, 250,
    ]);
    expect(table[2]).toEqual([
      'Flour', 'flour', 100, 1, MeasuringUnit.gr, ProductType.hardItem, undefined,
    ]);
  });
});
