import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  IonContent: class IonContent {},
  ModalController: class ModalController {},
}));

import { IonContent, ModalController } from '@ionic/angular';
import { CalendarRecipyInDatabase_Reworked, RecipyForCalendar_Reworked } from 'src/app/models/calendar.models';
import { SLItem, ShoppingList } from 'src/app/models/shopping-list.models';
import { MeasuringUnit } from 'src/app/models/recipies.models';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { DialogsService } from 'src/app/services/dialogs.service';
import { ProductsService } from 'src/app/services/products.service';
import { RecipiesService } from 'src/app/services/recipies.service';
import { ShoppingListService } from 'src/app/services/shopping-list.service';
import { UserDataService } from 'src/app/services/user-data.service';
import {
  createCalendarDatabaseItemFixture,
  createCalendarItemFixture,
  createDataMappingServiceMock,
  createDialogsServiceMock,
  createIonContentMock,
  createModalControllerMock,
  createProductsServiceMock,
  createRecipeFixture,
  createRecipiesServiceMock,
  createScrollEventMock,
  createShoppingListFixture,
  createShoppingListServiceMock,
  createUserDataServiceMock,
} from 'src/testing/mocks';
import { IngredientsForDatesArrayComponent } from './ingredients-for-dates-array.component';

describe('IngredientsForDatesArrayComponent', () => {
  let component: IngredientsForDatesArrayComponent;
  let fixture: ComponentFixture<IngredientsForDatesArrayComponent>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;
  let dialogs: ReturnType<typeof createDialogsServiceMock>;
  let shoppingLists: ReturnType<typeof createShoppingListServiceMock>;
  let products: ReturnType<typeof createProductsServiceMock>;
  let recipies: ReturnType<typeof createRecipiesServiceMock>;
  let plannedRecipies: ReturnType<typeof signal<CalendarRecipyInDatabase_Reworked[]>>;
  let userLists: ReturnType<typeof signal<ShoppingList[]>>;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let modal: ReturnType<typeof createModalControllerMock<ShoppingList[]>>;

  beforeEach(async () => {
    mapping = createDataMappingServiceMock({
      getProductNameById: vi.fn((id: string) => id === 'product-1' ? 'Flour' : id),
      getDefaultMU: vi.fn(() => MeasuringUnit.gr),
    });
    dialogs = createDialogsServiceMock();
    shoppingLists = createShoppingListServiceMock();
    products = createProductsServiceMock();
    recipies = createRecipiesServiceMock();
    plannedRecipies = signal<CalendarRecipyInDatabase_Reworked[]>([]);
    userLists = signal<ShoppingList[]>([]);
    userData = {
      ...createUserDataServiceMock(),
      userPlannedRecipies: plannedRecipies.asReadonly(),
      userShoppingLists: userLists.asReadonly(),
    };
    modal = createModalControllerMock<ShoppingList[]>();

    await TestBed.configureTestingModule({
      declarations: [IngredientsForDatesArrayComponent],
      providers: [
        { provide: DataMappingService, useValue: mapping },
        { provide: DialogsService, useValue: dialogs },
        { provide: ShoppingListService, useValue: shoppingLists },
        { provide: ProductsService, useValue: products },
        { provide: RecipiesService, useValue: recipies },
        { provide: UserDataService, useValue: userData },
        { provide: ModalController, useValue: modal },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(IngredientsForDatesArrayComponent, { set: { template: '' } })
      .compileComponents();
    fixture = TestBed.createComponent(IngredientsForDatesArrayComponent);
    component = fixture.componentInstance;
  });

  it('aggregates planned recipe ingredients for selected dates', () => {
    recipies.recipies.set([
      createRecipeFixture({
        id: 'recipe-1',
        ingrediends: [
          { product: 'product-1', amount: 100, defaultUnit: MeasuringUnit.gr },
          { product: 'product-2', amount: 50, defaultUnit: MeasuringUnit.gr },
        ],
      }),
    ]);
    component.datesArray = ['2026-03-01'];
    fixture.detectChanges();
    plannedRecipies.set([
      createCalendarDatabaseItemFixture({
        recipyId: 'recipe-1',
        endTime: new Date('2026-03-01T10:00:00.000Z'),
        portions: 2,
        amountPerPortion: 300,
      }),
      createCalendarDatabaseItemFixture({
        recipyId: 'recipe-1',
        endTime: new Date('2026-03-02T10:00:00.000Z'),
      }),
    ]);
    fixture.detectChanges();

    expect(component.itemsTree).toHaveLength(2);
    expect(component.itemsTree?.map(item => item.id)).toEqual(['product-1', 'product-2']);
    expect(component.itemsTree?.[0].items).toHaveLength(1);
    expect(component.itemsTree?.[0].items[0].recipyId).toEqual(['recipe-1']);
    expect(mapping.getCoeficient).toHaveBeenCalledWith(
      expect.any(Array),
      2,
      300,
      false,
    );
  });

  it('combines duplicate products, normalizes totals, and sorts the tree by name', () => {
    component.buildTree([
      { product: 'product-2', amount: '25', defaultUnit: MeasuringUnit.gr, recipyId: ['r-1'], date: new Date() },
      { product: 'product-1', amount: '100', defaultUnit: MeasuringUnit.gr, recipyId: ['r-1'], date: new Date() },
      { product: 'product-1', amount: '200', defaultUnit: MeasuringUnit.gr, recipyId: ['r-2'], date: new Date() },
    ]);

    expect(component.itemsTree?.map(item => item.name)).toEqual(['Flour', 'product-2']);
    expect(component.itemsTree?.[0].total).toBe(300);
    expect(component.itemsTree?.[0].items).toHaveLength(2);
    expect(component.itemsTree?.[0].unit).toBe(MeasuringUnit.gr);
  });

  it('reports already-added items and removes them only after confirmation', async () => {
    const list = createShoppingListFixture({
      name: 'Pantry',
      items: [{ title: 'Flour', amount: '300 гр', editMode: false, completed: false }],
    });
    component.myLists = [list];
    const flour: SLItem = {
      id: 'product-1',
      name: 'Flour',
      total: 300,
      unit: MeasuringUnit.gr,
      items: [],
    };

    expect(component.getHasBeenAddedToList(flour)).toBe('Pantry');
    expect(component.getAmountInList(flour)).toBe('300 гр');
    component.removeFromList(flour, 'Pantry');
    await Promise.resolve();

    expect(component.myLists[0].items).toEqual([]);
    expect(shoppingLists.updateShoppingList).toHaveBeenCalledWith(component.myLists);
  });

  it('records and restores scroll and tears down its subscription', () => {
    const content = createIonContentMock();
    const teardown = vi.fn();
    component.destroyed$.subscribe(teardown);
    component.content = content as unknown as IonContent;
    component.recordScroll(createScrollEventMock(245));
    component.setScroll();

    expect(component.scrollPoint).toBe(245);
    expect(content.scrollEvents).toBe(true);
    expect(content.scrollToPoint).toHaveBeenCalledWith(null, 245, 0);
    expect(component.resetScrollPoint).toBe(true);

    component.ngOnDestroy();
    expect(teardown).toHaveBeenCalledOnce();
  });

  it('opens the add-item overlay and persists confirmed list data', async () => {
    const updated = [createShoppingListFixture({ name: 'Pantry' })];
    modal.overlay.setDismissResult('confirm', updated);
    const ingredient: SLItem = {
      id: 'product-1',
      name: 'Flour',
      total: 100,
      unit: MeasuringUnit.gr,
      items: [],
    };
    component.myLists = [createShoppingListFixture()];
    recipies.recipies.set([createRecipeFixture()]);

    await component.addToList(ingredient);

    expect(modal.create).toHaveBeenCalledOnce();
    expect(modal.overlay.present).toHaveBeenCalledOnce();
    expect(shoppingLists.updateShoppingList).toHaveBeenCalledWith(updated);
  });

  it('calculates coefficient and formats selected dates for the header', () => {
    const recipe: RecipyForCalendar_Reworked = createCalendarItemFixture({
      portions: 2,
      amountPerPortion: 500,
      ingrediends: [{ product: 'product-1', amount: 200, defaultUnit: MeasuringUnit.gr }],
    });
    expect(component.getCoef(recipe)).toBe(5);

    component.datesArray = ['20260301'];
    component.moment = vi.fn(() => ({ format: () => '01 Mar' })) as unknown as typeof component.moment;
    expect(component.getDatesForHeader()).toContain('01');
  });
});
