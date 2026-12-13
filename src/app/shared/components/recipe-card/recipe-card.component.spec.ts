import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { ModalController } from '@ionic/angular';
import { vi } from 'vitest';

import { createCalendarItemFixture } from 'src/testing/mocks';
import { AddRecipyToCalendarModalComponent } from 'src/app/pages/calendar/components/add-recipy-to-calendar-modal/add-recipy-to-calendar-modal.component';
import { DishType, MeasuringUnit } from 'src/app/models/recipies.models';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { UserDataService } from 'src/app/services/user-data.service';
import {
  createActivatedRouteMock,
  createDataMappingServiceMock,
  createModalControllerMock,
  createRecipeFixture,
  createRouterMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { RecipeCardComponent } from './recipe-card.component';

vi.mock('@ionic/angular', () => ({
  IonicModule: class IonicModule {},
  IonModal: class IonModal {},
  ModalController: class ModalController {},
}));

describe('RecipeCardComponent', () => {
  let fixture: ComponentFixture<RecipeCardComponent>;
  let component: RecipeCardComponent;
  let router: ReturnType<typeof createRouterMock>;
  let route: ReturnType<typeof createActivatedRouteMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;
  let modal: ReturnType<typeof createModalControllerMock>;

  const recipe = createRecipeFixture({
    id: 'selected-recipe',
    name: 'A long compact recipe title for a narrow card',
    portionSize: 250,
    type: [DishType['дієтичне меню'], DishType['потребує попередньої підготовки']],
    steps: Array.from({ length: 75 }, (_, index) => ({
      description: `Long preparation step ${index}`,
      timeActive: 1,
      timePassive: 2,
    })),
    ingrediends: Array.from({ length: 75 }, (_, index) => ({
      product: `product-${index}`,
      amount: index + 1,
      defaultUnit: index % 2 === 0 ? MeasuringUnit.gr : MeasuringUnit.none,
    })),
  });

  beforeEach(async () => {
    router = createRouterMock({ url: '/recipies/origin' });
    route = createActivatedRouteMock();
    userData = createUserDataServiceMock();
    userData.setCurrentUser(createUserFixture({
      collections: Array.from({ length: 50 }, (_, index) => ({
        name: `Collection ${index}`,
        recipies: index % 2 === 0 ? ['selected-recipe'] : [],
      })),
    }));
    mapping = createDataMappingServiceMock({
      getIngredientText: vi.fn((ingredient: { product: string }) => `Ingredient ${ingredient.product}`),
      getProductNameById: vi.fn((id: string) => `Product ${id}`),
    });
    modal = createModalControllerMock(undefined, { role: 'cancel', data: undefined });

    await TestBed.configureTestingModule({
      imports: [RecipeCardComponent],
      providers: [
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route },
        { provide: UserDataService, useValue: userData },
        { provide: DataMappingService, useValue: mapping },
        { provide: ModalController, useValue: modal },
      ],
    })
      .overrideComponent(RecipeCardComponent, { set: { imports: [], template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(RecipeCardComponent);
    fixture.componentRef.setInput('recipy', recipe);
    fixture.detectChanges();
    component = fixture.componentInstance;
  });

  it('cycles card state 0-1-2-0 and reset stops only that click event', () => {
    const event = { stopPropagation: vi.fn() } as unknown as Event;
    expect(component.clickState).toBe(0);

    component.cycleStates();
    component.cycleStates();
    component.cycleStates();
    expect(component.clickState).toBe(0);
    component.cycleStates();
    component.resetCard(event);

    expect(component.clickState).toBe(0);
    expect(event.stopPropagation).toHaveBeenCalledOnce();
  });

  it('constructs details navigation for only the selected card and relative route', () => {
    component.goFullRecipy();

    expect(router.navigate).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['recipy/', 'selected-recipe'], { relativeTo: route });
  });

  it('opens the calendar modal with a defensive recipe signal and sparse portion data', async () => {
    const snapshot = structuredClone(recipe);

    await component.onAddRecipyToCalendar();

    expect(modal.create).toHaveBeenCalledOnce();
    const options = modal.create.mock.calls[0]?.[0] as {
      component: unknown;
      componentProps: { selectedRecipy: ReturnType<typeof signal>; isEditMode: boolean; portionSize: ReturnType<typeof signal> };
    };
    expect(options.component).toBe(AddRecipyToCalendarModalComponent);
    expect(options.componentProps.isEditMode).toBe(true);
    expect(options.componentProps.selectedRecipy()).toEqual(recipe);
    expect(options.componentProps.selectedRecipy()).not.toBe(recipe);
    expect(options.componentProps.portionSize()).toBe(250);
    expect(modal.overlay.present).toHaveBeenCalledOnce();
    expect(recipe).toEqual(snapshot);
  });

  it('returns to the originating route without mutation when the modal is cancelled', async () => {
    const snapshot = structuredClone(recipe);

    await component.onAddRecipyToCalendar();

    expect(userData.addRecipyToCalendar).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(router.url).toBe('/recipies/origin');
    expect(recipe).toEqual(snapshot);
  });

  it('confirms the exact calendar result once and preserves that payload identity', async () => {
    const calendarEntry = createCalendarItemFixture({ id: recipe.id, name: recipe.name });
    modal.overlay.setDismissResult('confirm', calendarEntry);

    await component.onAddRecipyToCalendar();

    expect(userData.addRecipyToCalendar).toHaveBeenCalledOnce();
    expect(userData.addRecipyToCalendar).toHaveBeenCalledWith(calendarEntry);
  });

  it('blocks duplicate modal opens while presentation or dismissal is pending', async () => {
    let resolveModal!: (overlay: typeof modal.overlay) => void;
    modal.create.mockImplementation(() => new Promise(resolve => {
      resolveModal = resolve;
    }));

    const first = component.onAddRecipyToCalendar();
    await component.onAddRecipyToCalendar();

    expect(modal.create).toHaveBeenCalledOnce();
    expect(component.isCalendarPending).toBe(true);

    resolveModal(modal.overlay);
    await first;
    expect(component.isCalendarPending).toBe(false);
  });

  it('releases modal protection when presentation rejects and leaves navigation/state unchanged', async () => {
    const failure = new Error('presentation failed');
    modal.overlay.setPresentError(failure);

    await expect(component.onAddRecipyToCalendar()).rejects.toThrow(failure);

    expect(component.isCalendarPending).toBe(false);
    expect(userData.addRecipyToCalendar).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('provides exact ingredient/unit/product text and computes long lists without input mutation', () => {
    const snapshot = structuredClone(recipe);
    fixture.componentRef.setInput('productPreferencesChips', [
      { name: 'Warning 1', productId: 'product-1', color: 'warning' },
      { name: 'Warning 2', productId: 'product-999', color: 'danger' },
    ]);
    fixture.detectChanges();

    expect(component.activePreparationTime()).toBe(75);
    expect(component.passivePreparationTime()).toBe(150);
    expect(component.totalPreparatinTime()).toBe(225);
    expect(component.isNeedsAdvancePreparation()).toBe(true);
    expect(component.$includedInCollections()).toHaveLength(25);
    expect(component.$recipyCollections()).toHaveLength(50);
    expect(component.productPreferencesToShow()?.map(chip => chip.name)).toEqual(['Warning 1']);
    expect(component.getIngredientText(recipe.ingrediends[0])).toBe('Ingredient product-0');
    expect(component.getUnitText(MeasuringUnit.ml)).toBe('мл');
    expect(component.getProductText('product-7')).toBe('Product product-7');
    expect(recipe).toEqual(snapshot);
  });

  it('handles sparse optional collections, chips, portion, and no-warning inputs', () => {
    const sparse = createRecipeFixture({
      id: 'sparse',
      portionSize: undefined,
      ingrediends: [],
      steps: [],
      type: [],
    });
    userData.setCurrentUser(createUserFixture({ collections: [{ name: 'Missing IDs', recipies: undefined as unknown as string[] }] }));
    fixture.componentRef.setInput('recipy', sparse);
    fixture.componentRef.setInput('productPreferencesChips', null);
    fixture.detectChanges();

    expect(component.$includedInCollections()).toEqual([]);
    expect(component.productPreferencesToShow()).toEqual(undefined);
    expect(component.isShowProductsWarning()).toBeUndefined();
    expect(component.activePreparationTime()).toBe(0);
    expect(component.passivePreparationTime()).toBe(0);
  });
});
