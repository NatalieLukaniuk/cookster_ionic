import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  ActionSheetController: class ActionSheetController {},
  ModalController: class ModalController {},
  ToastController: class ToastController {},
}));

import { ModalController } from '@ionic/angular';
import { SLItem } from 'src/app/models/shopping-list.models';
import { DialogsService } from 'src/app/services/dialogs.service';
import { ProductsService } from 'src/app/services/products.service';
import { ShoppingListService } from 'src/app/services/shopping-list.service';
import {
  createDialogsServiceMock,
  createModalControllerMock,
  createProductsServiceMock,
  createRecipeFixture,
  createShoppingListFixture,
  createShoppingListServiceMock,
} from 'src/testing/mocks';
import { AddToListModalComponent } from './add-to-list-modal.component';

describe('AddToListModalComponent', () => {
  let component: AddToListModalComponent;
  let modal: ReturnType<typeof createModalControllerMock>;
  let dialogs: ReturnType<typeof createDialogsServiceMock>;
  let shoppingListService: ReturnType<typeof createShoppingListServiceMock>;

  beforeEach(async () => {
    modal = createModalControllerMock();
    dialogs = createDialogsServiceMock();
    shoppingListService = createShoppingListServiceMock();
    await TestBed.configureTestingModule({
      declarations: [AddToListModalComponent],
      providers: [
        { provide: ModalController, useValue: modal },
        { provide: DialogsService, useValue: dialogs },
        { provide: ProductsService, useValue: createProductsServiceMock() },
        { provide: ShoppingListService, useValue: shoppingListService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(AddToListModalComponent, { set: { template: '' } })
      .compileComponents();
    component = TestBed.createComponent(AddToListModalComponent).componentInstance;
  });

  it('cancels the overlay once with a cancel role', () => {
    component.cancel();

    expect(modal.dismiss).toHaveBeenCalledOnce();
    expect(modal.dismiss).toHaveBeenCalledWith(null, 'cancel');
  });

  it('adds a planned ingredient to the selected list and confirms with all lists', () => {
    const list = createShoppingListFixture({ name: 'Pantry' });
    const ingredient: SLItem = {
      id: 'flour',
      name: 'Flour',
      total: 250,
      unit: 1,
      items: [],
    };
    component.isPlannedIngredient = true;
    component.ingredient = ingredient;
    component.lists = [list];
    component.selectedList = list.name;
    component.amountToAdd = '250 гр';

    component.confirm();

    expect(list.items).toEqual([{
      title: 'Flour',
      amount: '250 гр',
      editMode: false,
      completed: false,
    }]);
    expect(shoppingListService.updateTimeStamp).toHaveBeenCalledWith(list);
    expect(modal.dismiss).toHaveBeenCalledWith([list], 'confirm');
  });

  it('validates custom products and adds an empty custom list', () => {
    component.isPlannedIngredient = false;
    component.lists = [];
    component.addList();
    expect(component.lists).toEqual([{ name: '', isExpanded: false, items: [] }]);
    expect(component.isAddNewList).toBe(false);
    expect(component.isValid).toBe(false);

    component.lists[0].name = 'Groceries';
    component.selectedList = 'Groceries';
    component.onItemSelected('Apples');
    component.amountToAdd = '3';
    expect(component.isValid).toBe(true);

    component.confirm();
    expect(component.lists[0].items[0]).toEqual({
      title: 'Apples',
      amount: '3',
      editMode: false,
      completed: false,
    });
  });

  it('removes a list only after confirmation and formats recipe names', async () => {
    const list = createShoppingListFixture({
      name: 'Old list',
      items: [{ title: 'Rice', amount: '1 kg', editMode: false, completed: false }],
    });
    component.lists = [list];
    component.allRecipies = [createRecipeFixture({ id: 'recipe-1', name: 'Soup' })];

    component.onDeleteList(list);
    await Promise.resolve();

    expect(dialogs.openConfirmationDialog).toHaveBeenCalledWith(
      'Видалити список Old list?',
      '1 інгридієнтів буде з нього вилучено',
    );
    expect(component.lists).toEqual([]);
    expect(component.getrecipyName('recipe-1')).toBe('Soup');
  });

  it('does not dismiss after timestamp persistence rejects synchronously', () => {
    const persistenceError = new Error('offline');
    shoppingListService.updateTimeStamp = vi.fn(() => {
      throw persistenceError;
    });
    component.isPlannedIngredient = true;
    component.ingredient = { id: 'flour', name: 'Flour', total: 1, unit: 1, items: [] };
    component.lists = [createShoppingListFixture({ name: 'Pantry' })];
    component.selectedList = 'Pantry';

    expect(() => component.confirm()).toThrow(persistenceError);
    expect(modal.dismiss).not.toHaveBeenCalled();
  });
});
