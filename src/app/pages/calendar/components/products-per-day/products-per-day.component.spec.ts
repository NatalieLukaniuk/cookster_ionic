import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  IonModal: class IonModal {},
  ModalController: class ModalController {},
}));

import { ModalController } from '@ionic/angular';
import {
  createCalendarItemFixture,
  createDataMappingServiceMock,
  createIngredientFixture,
  createModalControllerMock,
  createShoppingListFixture,
  createShoppingListServiceMock,
  createUserDataServiceMock,
} from 'src/testing/mocks';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { ShoppingListService } from 'src/app/services/shopping-list.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { CalendarReworkedService } from '../../calendar-reworked.service';
import { ProductsPerDayComponent } from './products-per-day.component';

describe('ProductsPerDayComponent', () => {
  let fixture: ComponentFixture<ProductsPerDayComponent>;
  let modal: ReturnType<typeof createModalControllerMock>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;
  let shopping: ReturnType<typeof createShoppingListServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  const dayRecipes = signal<ReturnType<typeof createCalendarItemFixture>[]>([]);

  beforeEach(() => {
    modal = createModalControllerMock();
    mapping = createDataMappingServiceMock({
      getCoeficient: vi.fn((_ingredients, portions) => portions),
      getIngredientText: vi.fn(ingredient => `Ingredient ${ingredient.product}`),
    });
    shopping = createShoppingListServiceMock();
    userData = createUserDataServiceMock({
      userShoppingLists: signal([createShoppingListFixture({ name: 'Weekly' })]).asReadonly(),
    });
    dayRecipes.set([]);
    TestBed.configureTestingModule({
      declarations: [ProductsPerDayComponent],
      imports: [CommonModule],
      providers: [
        { provide: ModalController, useValue: modal },
        { provide: DataMappingService, useValue: mapping },
        { provide: ShoppingListService, useValue: shopping },
        { provide: UserDataService, useValue: userData },
        { provide: CalendarReworkedService, useValue: { currentDayRecipies: dayRecipes.asReadonly() } },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    });
    fixture = TestBed.createComponent(ProductsPerDayComponent);
    fixture.detectChanges();
  });

  it('aggregates duplicate ingredients using each recipe coefficient and sorts ingredient text', () => {
    const recipe1 = createCalendarItemFixture({
      portions: 2,
      ingrediends: [
        createIngredientFixture({ product: 'zucchini', amount: 10 }),
        createIngredientFixture({ product: 'shared', amount: 5 }),
      ],
    });
    const recipe2 = createCalendarItemFixture({
      portions: 3,
      ingrediends: [
        createIngredientFixture({ product: 'shared', amount: 7 }),
        createIngredientFixture({ product: 'apple', amount: 2 }),
      ],
    });
    dayRecipes.set([recipe1, recipe2]);
    fixture.detectChanges();

    expect(fixture.componentInstance.products.map(product => product.product)).toEqual([
      'apple',
      'shared',
      'zucchini',
    ]);
    expect(fixture.componentInstance.products.find(product => product.product === 'shared')?.amount).toBe(31);
    expect(mapping.getCoeficient).toHaveBeenCalledWith(
      recipe1.ingrediends,
      recipe1.portions,
      recipe1.amountPerPortion,
      false,
    );
    expect(fixture.componentInstance.products.find(product => product.product === 'shared')?.ingredient)
      .toBe('Ingredient shared');
  });

  it('keeps ingredients for cached recipes even when a product is not in the catalogue', () => {
    dayRecipes.set([createCalendarItemFixture({
      ingrediends: [createIngredientFixture({ product: 'missing-product', amount: 4 })],
    })]);
    fixture.detectChanges();

    expect(fixture.componentInstance.products).toEqual([
      expect.objectContaining({ product: 'missing-product', amount: 4, ingredient: 'Ingredient missing-product' }),
    ]);
  });

  it('loads shopping-list timestamps on initialization and handles an empty day', () => {
    expect(shopping.loadTimestamps).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.products).toEqual([]);
  });

  it('adds a planned product to the shopping list only when the modal confirms', async () => {
    const ingredient = createIngredientFixture({ product: 'flour', amount: 200 });
    const display = { ...ingredient, ingredient: 'Flour' };
    modal.overlay.setDismissResult('confirm', ['Weekly']);

    await fixture.componentInstance.addToList(display);
    expect(modal.create).toHaveBeenCalledWith(expect.objectContaining({
      componentProps: expect.objectContaining({
        ingredient: { total: 200, name: 'Flour', id: 'flour', unit: ingredient.defaultUnit, items: [] },
        isPlannedIngredient: true,
      }),
    }));
    expect(shopping.updateShoppingList).toHaveBeenCalledWith(['Weekly']);

    modal.overlay.setDismissResult('cancel', ['Weekly']);
    await fixture.componentInstance.addToList(display);
    expect(shopping.updateShoppingList).toHaveBeenCalledTimes(1);
  });
});
