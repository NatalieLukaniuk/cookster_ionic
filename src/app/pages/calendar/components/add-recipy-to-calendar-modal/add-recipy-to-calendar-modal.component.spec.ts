import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  IonModal: class IonModal {},
  ModalController: class ModalController {},
}));

import { IonModal, ModalController } from '@ionic/angular';
import { FiltersService } from 'src/app/filters/services/filters.service';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import {
  createCalendarItemFixture,
  createDataMappingServiceMock,
  createFiltersServiceMock,
  createInfiniteScrollEventMock,
  createIonModalMock,
  createModalControllerMock,
  createRecipeFixture,
  createRecipiesServiceMock,
  createScrollEventMock,
  createUserDataServiceMock,
  expectInfiniteScrollDisabled,
} from 'src/testing/mocks';
import { AddRecipyToCalendarModalComponent } from './add-recipy-to-calendar-modal.component';

describe('AddRecipyToCalendarModalComponent', () => {
  let component: AddRecipyToCalendarModalComponent;
  let fixture: ComponentFixture<AddRecipyToCalendarModalComponent>;
  let recipies: ReturnType<typeof createRecipiesServiceMock>;
  let filters: ReturnType<typeof createFiltersServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;
  let modalController: ReturnType<typeof createModalControllerMock>;
  let inlineModal: ReturnType<typeof createIonModalMock>;

  beforeEach(async () => {
    recipies = createRecipiesServiceMock();
    filters = createFiltersServiceMock();
    userData = createUserDataServiceMock();
    mapping = createDataMappingServiceMock();
    modalController = createModalControllerMock();
    inlineModal = createIonModalMock();

    await TestBed.configureTestingModule({
      declarations: [AddRecipyToCalendarModalComponent],
      providers: [
        { provide: RecipiesService, useValue: recipies },
        { provide: FiltersService, useValue: filters },
        { provide: UserDataService, useValue: userData },
        { provide: DataMappingService, useValue: mapping },
        { provide: ModalController, useValue: modalController },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(AddRecipyToCalendarModalComponent, { set: { template: '' } })
      .compileComponents();
    fixture = TestBed.createComponent(AddRecipyToCalendarModalComponent);
    component = fixture.componentInstance;
    component.modal = inlineModal as unknown as IonModal;
  });

  it('initializes portions, filters the visible page, and expands on infinite scroll', () => {
    recipies.recipies.set([
      createRecipeFixture({ id: 'r1' }),
      createRecipeFixture({ id: 'r2' }),
      createRecipeFixture({ id: 'r3' }),
      createRecipeFixture({ id: 'r4' }),
    ]);
    fixture.detectChanges();

    expect(component.portions()).toBe(4);
    expect(component.currentView).toBe(component.AddRecipyToCalView.SelectRecipy);
    // The existing filter uses an inclusive index, so the first page contains four cards.
    expect(component.$recipiesToDisplay()).toHaveLength(4);
    expectInfiniteScrollDisabled(component.$recipies().length <= component.numberOfRecipiesToDisplay(), false);

    const infiniteEvent = createInfiniteScrollEventMock();
    component.onIonInfinite(infiniteEvent);
    expect(component.$recipiesToDisplay()).toHaveLength(4);
    expect(infiniteEvent.target.complete).toHaveBeenCalledOnce();
    expect(infiniteEvent.complete).not.toHaveBeenCalled();
    expectInfiniteScrollDisabled(component.$recipies().length <= component.numberOfRecipiesToDisplay(), true);
  });

  it('selects a recipe and handles date, portion, amount, and scroll events', () => {
    const recipe = createRecipeFixture({ portionSize: 180 });
    component.onRecipyClicked(recipe);
    component.onDateChanged('2026-03-01T10:15:00.000Z');
    component.onAmountSelected(220);
    component.ngOnInit();
    component.onPortionsSelected(2);

    expect(component.selectedRecipy()).toEqual(recipe);
    expect(component.portionSize()).toBe(220);
    expect(component.portions()).toBe(2);
    expect(component.currentView).toBe(component.AddRecipyToCalView.SetAmount);
    expect(component.isAddDisabled()).toBe(false);
    expect(component.coeficient()).toBe(1);
    expect(mapping.getCoeficient).toHaveBeenCalledWith(
      recipe.ingrediends,
      2,
      220,
      false,
    );

    component.onscroll(createScrollEventMock(600));
    expect(component.showGoTop).toBe(true);
    const scrollContent = { scrollToTop: vi.fn() };
    component.scrollingContainer = scrollContent;
    component.goTop();
    expect(scrollContent.scrollToTop).toHaveBeenCalledOnce();
  });

  it('adds a valid recipe once per confirm call and dismisses the inline modal', () => {
    const recipe = createRecipeFixture();
    component.selectedRecipy.set(recipe);
    component.portions.set(3);
    component.portionSize.set(200);
    component.selectedTime.set(new Date('2026-03-01T10:15:00.000Z'));

    component.addRecipyToCalendar();

    expect(userData.addRecipyToCalendar).toHaveBeenCalledOnce();
    expect(userData.addRecipyToCalendar).toHaveBeenCalledWith(expect.objectContaining({
      id: recipe.id,
      portions: 3,
      amountPerPortion: 200,
      endTime: component.selectedTime(),
    }));
    expect(inlineModal.dismiss).toHaveBeenCalledOnce();
  });

  it('does not add when the recipe or required amounts are missing', () => {
    component.portions.set(2);
    component.portionSize.set(200);
    component.addRecipyToCalendar();

    expect(component.isAddDisabled()).toBe(true);
    expect(userData.addRecipyToCalendar).not.toHaveBeenCalled();
    expect(inlineModal.dismiss).not.toHaveBeenCalled();
  });

  it('saves edited recipes through ModalController and cancels using the edit overlay', () => {
    const recipe = createCalendarItemFixture({ id: 'edit-recipe' });
    component.isEditMode = true;
    component.entryId = recipe.entryId;
    component.selectedRecipy.set(recipe);
    component.portions.set(2);
    component.portionSize.set(300);
    component.selectedTime.set(new Date('2026-03-02T10:15:00.000Z'));

    component.saveUpdatedRecipyToCalendar();
    expect(modalController.dismiss).toHaveBeenCalledWith(
      expect.objectContaining({ entryId: recipe.entryId, portions: 2, amountPerPortion: 300 }),
      'confirm',
    );
    component.cancel();
    expect(modalController.dismiss).toHaveBeenCalledWith(null, 'cancel');
    expect(inlineModal.dismiss).not.toHaveBeenCalled();
  });
});
