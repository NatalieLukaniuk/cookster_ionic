/* tslint:disable:no-unused-variable */
import { CommonModule } from '@angular/common';
import { Component, ContentChild, CUSTOM_ELEMENTS_SCHEMA, TemplateRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IonModal } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DataMappingService } from 'src/app/services/data-mapping.service';
import { FiltersService } from 'src/app/filters/services/filters.service';
import { ProductsService } from 'src/app/services/products.service';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import {
  createDataMappingServiceMock,
  createFiltersServiceMock,
  createIonModalMock,
  createProductFixture,
  createProductsServiceMock,
  createRecipiesServiceMock,
  createUserDataServiceMock,
  createUserFixture,
  makeFilters,
} from 'src/testing/mocks';
import { FiltersComponent } from './filters.component';

@Component({
  selector: 'ion-modal',
  template: '<ng-container [ngTemplateOutlet]="content"></ng-container>',
})
class IonModalContentStub {
  @ContentChild(TemplateRef) content: TemplateRef<unknown> | null = null;
}

vi.mock('@ionic/angular', () => ({
  IonModal: class IonModal {},
}));

describe('FiltersComponent composed modal', () => {
  let fixture: ComponentFixture<FiltersComponent>;
  let component: FiltersComponent;
  let filters: ReturnType<typeof createFiltersServiceMock>;
  let products: ReturnType<typeof createProductsServiceMock>;
  let recipies: ReturnType<typeof createRecipiesServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;
  let modal: ReturnType<typeof createIonModalMock>;

  beforeEach(async () => {
    filters = createFiltersServiceMock();
    products = createProductsServiceMock();
    recipies = createRecipiesServiceMock();
    userData = createUserDataServiceMock();
    mapping = createDataMappingServiceMock();
    await TestBed.configureTestingModule({
      declarations: [FiltersComponent, IonModalContentStub],
      imports: [CommonModule],
      providers: [
        { provide: FiltersService, useValue: filters },
        { provide: ProductsService, useValue: products },
        { provide: RecipiesService, useValue: recipies },
        { provide: UserDataService, useValue: userData },
        { provide: DataMappingService, useValue: mapping },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(FiltersComponent);
    component = fixture.componentInstance;
    modal = createIonModalMock();
    component.modal = modal as unknown as IonModal;
  });

  it('renders the trigger, modal shell, count, and collection controls from cached state', () => {
    const first = createProductFixture({ id: 'first' });
    const second = createProductFixture({ id: 'second' });
    products.products.set([first, second]);
    products.sortedProducts.set([second, first]);
    userData.setCurrentUser(createUserFixture({ collections: [{ name: 'Breakfast', recipies: [] }] }));

    fixture.componentRef.setInput('pageId', 'home');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('ion-modal')).not.toBeNull();
    expect(element.querySelector('ion-header')).not.toBeNull();
    expect(element.querySelector('ion-content')).not.toBeNull();
    expect(element.querySelector('app-collection-selector')).not.toBeNull();
    expect(element.textContent).toContain('Знайдено 0 рецептів');
    expect(component.$sortedProducts()).toEqual([second, first]);
  });

  it('keeps cached empty products and no collections renderable', () => {
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(component.$products()).toEqual([]);
    expect(element.querySelectorAll('app-product-autocomplete')).toHaveLength(2);
    expect(element.querySelector('app-collection-selector')).toBeNull();
  });

  it('displays product names through the mapping service', () => {
    const product = createProductFixture({ id: 'product-42' });
    mapping.getProductNameById.mockReturnValue('Localized product');

    expect(component.getProductText(product)).toBe('Localized product');
    expect(mapping.getProductNameById).toHaveBeenCalledWith('product-42');
  });

  it('delegates include selection once and clears only its autocomplete', () => {
    const clearWith = vi.fn();
    const clearWithout = vi.fn();
    component.withAutocomplete = { clearSearch: clearWith } as never;
    component.withoutAutocomplete = { clearSearch: clearWithout } as never;
    const product = createProductFixture({ id: 'included' });

    component.addToDisplayWith(product);

    expect(filters.toggleIngredsToshow).toHaveBeenCalledOnce();
    expect(filters.toggleIngredsToshow).toHaveBeenCalledWith('included');
    expect(clearWith).toHaveBeenCalledOnce();
    expect(clearWithout).not.toHaveBeenCalled();
  });

  it('delegates exclude selection once and clears only its autocomplete', () => {
    const clearWith = vi.fn();
    const clearWithout = vi.fn();
    component.withAutocomplete = { clearSearch: clearWith } as never;
    component.withoutAutocomplete = { clearSearch: clearWithout } as never;
    const product = createProductFixture({ id: 'excluded' });

    component.addToDisplayWithout(product);

    expect(filters.toggleIngredsToNotshow).toHaveBeenCalledOnce();
    expect(filters.toggleIngredsToNotshow).toHaveBeenCalledWith('excluded');
    expect(clearWithout).toHaveBeenCalledOnce();
    expect(clearWith).not.toHaveBeenCalled();
  });

  it('restores the pre-open filters and dismisses with cancel without navigation side effects', () => {
    const original = makeFilters({ search: 'cached', ingredientsToInclude: ['before'] });
    filters.currentFilters.set(original);
    component.onModalWillPresent();
    filters.currentFilters.set(makeFilters({ search: 'pending', tagsToShow: [1] }));

    component.cancel();

    expect(filters.setFilters).toHaveBeenCalledOnce();
    expect(filters.getCurrentFilters()).toEqual(original);
    expect(modal.dismiss).toHaveBeenCalledWith(null, 'cancel');
  });

  it('keeps local pending filters when confirm dismisses the owned modal', () => {
    component.onModalWillPresent();
    const pending = makeFilters({ search: 'confirmed' });
    filters.currentFilters.set(pending);

    component.confirm();

    expect(filters.getCurrentFilters()).toEqual(pending);
    expect(filters.setFilters).not.toHaveBeenCalled();
    expect(modal.dismiss).toHaveBeenCalledWith(null, 'confirm');
  });

  it('does not reset filters again when cancellation follows confirmation', () => {
    component.confirm();
    component.cancel();

    expect(filters.resetFilters).not.toHaveBeenCalled();
    expect(filters.setFilters).not.toHaveBeenCalled();
    expect(modal.dismiss).toHaveBeenCalledTimes(2);
  });
});
