import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ModalController } from '@ionic/angular';
import { vi } from 'vitest';

import {
  createDialogsServiceMock,
  createModalControllerMock,
  createOverlayMock,
  createRouterMock,
  createShoppingListServiceMock,
  createShoppingSlidingItemMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { DialogsService } from 'src/app/services/dialogs.service';
import { ShoppingListService } from 'src/app/services/shopping-list.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { ShoppingList, ShoppingListItem } from 'src/app/models/shopping-list.models';
import { AddToListModalComponent } from './components/add-to-list-modal/add-to-list-modal.component';
import { ControllerInputDialogComponent } from 'src/app/shared/components/dialogs/controller-input-dialog/controller-input-dialog.component';
import { ControllerListSelectDialogComponent } from 'src/app/shared/components/dialogs/controller-list-select-dialog/controller-list-select-dialog.component';
import { ShoppingListPage } from './shopping-list.page';

vi.mock('@ionic/angular', () => ({
  ModalController: class ModalController {},
}));

describe('ShoppingListPage', () => {
  let modal: ReturnType<typeof createModalControllerMock>;
  let shoppingListService: ReturnType<typeof createShoppingListServiceMock>;
  let userDataService: ReturnType<typeof createUserDataServiceMock>;
  let router: ReturnType<typeof createRouterMock>;
  let dialogs: ReturnType<typeof createDialogsServiceMock>;
  let page: ShoppingListPage;

  const pendingItem: ShoppingListItem = {
    title: 'Apples',
    amount: '3',
    editMode: false,
    completed: false,
  };
  const boughtItem: ShoppingListItem = {
    title: 'Bread',
    amount: '1',
    editMode: false,
    completed: true,
  };
  const initialLists: ShoppingList[] = [
    { name: 'Weekly', isExpanded: true, items: [pendingItem, boughtItem] },
    { name: 'Other', isExpanded: false, items: [] },
  ];

  beforeEach(async () => {
    modal = createModalControllerMock(createOverlayMock({ role: 'cancel' }));
    shoppingListService = createShoppingListServiceMock();
    userDataService = createUserDataServiceMock();
    userDataService.setCurrentUser(createUserFixture({ shoppingLists: initialLists }));
    router = createRouterMock();
    dialogs = createDialogsServiceMock();

    await TestBed.configureTestingModule({
      declarations: [ShoppingListPage],
      providers: [
        { provide: ModalController, useValue: modal },
        { provide: ShoppingListService, useValue: shoppingListService },
        { provide: UserDataService, useValue: userDataService },
        { provide: Router, useValue: router },
        { provide: DialogsService, useValue: dialogs },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    page = TestBed.createComponent(ShoppingListPage).componentInstance;
  });

  it('loads timestamps, starts on the buy tab, and filters bought state by list', () => {
    page.ngOnInit();

    expect(shoppingListService.loadTimestamps).toHaveBeenCalledOnce();
    expect(page.currentTab).toBe('купити');
    expect(page.hasNotBought(initialLists[0]!)).toBe(true);
    expect(page.hasBought(initialLists[0]!)).toBe(true);
    expect(page.hasNotBought(initialLists[1]!)).toBe(false);
    expect(page.hasBought(initialLists[1]!)).toBe(false);

    page.onTabChange({ detail: { value: 'куплені' } });
    expect(page.currentTab).toBe('куплені');
  });

  it('toggles the interacted item and sends the updated lists to persistence', () => {
    page.onSwiped(pendingItem, 'Weekly');

    expect(pendingItem.completed).toBe(true);
    expect(shoppingListService.updateShoppingList).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Weekly',
          items: expect.arrayContaining([expect.objectContaining({ title: 'Apples', completed: true })]),
        }),
      ]),
    );

    page.onSwiped(pendingItem, 'Weekly');
    expect(pendingItem.completed).toBe(false);
  });

  it('keeps current lists when custom-item entry is cancelled and persists confirmed data', async () => {
    await page.addCustomItem();
    const options = modal.create.mock.calls[0]?.[0] as {
      component: unknown;
      componentProps: { ingredient: object; lists: ShoppingList[]; isPlannedIngredient: boolean };
    };
    expect(options.component).toBe(AddToListModalComponent);
    expect(options.componentProps).toEqual({
      ingredient: {},
      lists: initialLists,
      isPlannedIngredient: false,
    });
    expect(shoppingListService.updateShoppingList).not.toHaveBeenCalled();

    const updated: ShoppingList[] = [{ name: 'Custom', isExpanded: false, items: [] }];
    modal.setDismissResult('confirm', updated);
    await page.addCustomItem();

    expect(shoppingListService.updateShoppingList).toHaveBeenCalledWith(updated);
  });

  it('removes bought items only after confirmation', async () => {
    page.removeBought();
    await vi.waitFor(() => expect(shoppingListService.updateShoppingList).toHaveBeenCalledOnce());

    const savedLists = shoppingListService.updateShoppingList.mock.calls[0]?.[0] as ShoppingList[];
    expect(savedLists[0]?.items).toEqual([pendingItem]);

    shoppingListService.updateShoppingList.mockClear();
    dialogs.setConfirmationResult(false);
    page.removeBought();
    await Promise.resolve();
    expect(shoppingListService.updateShoppingList).not.toHaveBeenCalled();
  });

  it('navigates to the selected calendar dates without duplicate navigation calls', () => {
    page.addFromCalendar(['2026-03-10', '2026-03-11']);
    expect(router.navigate).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith([
      'tabs',
      'shopping-list',
      'dates',
      '2026-03-10&2026-03-11',
    ]);
  });

  it('moves an item to a selected shopping list and preserves its amount', async () => {
    modal.setDismissResult('confirm', 'Other');

    await page.onChangeList(pendingItem, 'Weekly');

    const options = modal.create.mock.calls[0]?.[0] as {
      component: unknown;
      componentProps: { list: string[]; selected: string };
      initialBreakpoint: number;
    };
    expect(options.component).toBe(ControllerListSelectDialogComponent);
    expect(options.componentProps).toEqual({ list: ['Weekly', 'Other'], selected: 'Weekly' });
    expect(options.initialBreakpoint).toBe(0.75);
    expect(shoppingListService.updateShoppingList).toHaveBeenCalledWith([
      expect.objectContaining({
        name: 'Weekly',
        items: [boughtItem],
      }),
      expect.objectContaining({
        name: 'Other',
        items: [pendingItem],
      }),
    ]);
  });

  it('edits an item amount through the input dialog', async () => {
    modal.setDismissResult('confirm', '5');

    await page.onEditAmount(pendingItem, 'Weekly');

    const options = modal.create.mock.calls[0]?.[0] as {
      component: unknown;
      componentProps: { inputFieldLabel: string; fillValue: string };
      initialBreakpoint: number;
    };
    expect(options.component).toBe(ControllerInputDialogComponent);
    expect(options.componentProps).toEqual({
      inputFieldLabel: 'Редагувати кількість Apples',
      fillValue: '3',
    });
    expect(options.initialBreakpoint).toBe(0.5);
    expect(shoppingListService.updateShoppingList).toHaveBeenCalledWith([
      expect.objectContaining({
        name: 'Weekly',
        items: expect.arrayContaining([expect.objectContaining({ title: 'Apples', amount: '5' })]),
      }),
      initialLists[1],
    ]);
  });

  it('closes every sliding item when a list or amount dialog is cancelled', async () => {
    const first = createShoppingSlidingItemMock('pending-slide');
    const second = createShoppingSlidingItemMock('bought-slide');
    const query = vi.spyOn(document, 'querySelectorAll')
      .mockReturnValue([first, second] as unknown as NodeListOf<Element>);

    modal.setDismissResult('cancel');
    await page.onChangeList(pendingItem, 'Weekly');
    expect(first.close).toHaveBeenCalledOnce();
    expect(second.close).toHaveBeenCalledOnce();
    expect(first.getSlidingRatio()).toBe(0);
    expect(first.id).toBe('pending-slide');

    first.close.mockClear();
    second.close.mockClear();
    await page.onEditAmount(pendingItem, 'Weekly');
    expect(first.close).toHaveBeenCalledOnce();
    expect(second.close).toHaveBeenCalledOnce();
    expect(query).toHaveBeenCalledWith('.slidingContainer');
    query.mockRestore();
  });

  it('currently mutates the visible item before a failed persistence call', () => {
    const persistenceError = new Error('offline');
    shoppingListService.updateShoppingList.mockImplementation(() => {
      throw persistenceError;
    });

    expect(() => page.onSwiped(pendingItem, 'Weekly')).toThrow(persistenceError);
    expect(pendingItem.completed).toBe(true);
  });
});
