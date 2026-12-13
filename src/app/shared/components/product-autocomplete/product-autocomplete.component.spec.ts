/* tslint:disable:no-unused-variable */
import { NO_ERRORS_SCHEMA, SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Product } from 'src/app/models/recipies.models';
import { createProductFixture, setViewport } from 'src/testing/mocks';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProductAutocompleteComponent } from './product-autocomplete.component';

describe('ProductAutocompleteComponent', () => {
  let component: ProductAutocompleteComponent;
  let fixture: ComponentFixture<ProductAutocompleteComponent>;
  let autocomplete: { clear: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ProductAutocompleteComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductAutocompleteComponent);
    component = fixture.componentInstance;
    autocomplete = { clear: vi.fn() };
    fixture.detectChanges();
    component.autocomplete = autocomplete;
  });

  it('creates with an empty local product collection and the existing no-result template', () => {
    expect(component).toBeTruthy();
    expect(component.productsToDisplay).toEqual([]);
    expect(fixture.nativeElement.querySelector('ng-autocomplete')).toBeTruthy();
  });

  it('emits the exact product objects for duplicate labels without navigating or fetching', () => {
    const first = createProductFixture({ id: 'milk-1', name: 'Milk' });
    const second = createProductFixture({ id: 'milk-2', name: 'Milk' });
    const emitted = vi.fn<(product: Product) => void>();
    component.productSelected.subscribe(emitted);

    component.selectEvent(first);
    component.selectEvent(second);

    expect(emitted).toHaveBeenCalledTimes(2);
    expect(emitted.mock.calls[0][0]).toBe(first);
    expect(emitted.mock.calls[1][0]).toBe(second);
    expect(component.selectedProduct).toBe(second);
  });

  it('clones the source collection and appends the existing other option when enabled', () => {
    const products = [createProductFixture()];
    component.products = products;
    component.addNewProductAsOther = true;

    component.ngOnChanges({
      products: new SimpleChange(undefined, products, false),
      addNewProductAsOther: new SimpleChange(false, true, false),
    });

    expect(component.productsToDisplay).not.toBe(products);
    expect(component.productsToDisplay[0]).toBe(products[0]);
    expect(component.productsToDisplay.at(-1)).toMatchObject({ id: 'other', name: 'Інше' });
  });

  it('clears stale selection state on source changes and refreshes an exact surviving object', () => {
    const oldProduct = createProductFixture({ id: 'milk', name: 'Old milk' });
    component.products = [oldProduct];
    component.ngOnChanges({ products: new SimpleChange([], [oldProduct], false) });
    component.setSelected('milk');
    component.isSelected = true;

    const refreshed = createProductFixture({ id: 'milk', name: 'Fresh milk' });
    component.products = [refreshed];
    component.ngOnChanges({ products: new SimpleChange([oldProduct], [refreshed], false) });
    expect(component.initialValue).toBe(refreshed);

    component.products = [createProductFixture({ id: 'bread' })];
    component.ngOnChanges({ products: new SimpleChange([refreshed], component.products, false) });
    expect(component.initialValue).toBeNull();
    expect(component.selectedProduct).toBeNull();
    expect(component.isSelected).toBe(false);
  });

  it('clears the library and all local selection state', () => {
    const product = createProductFixture();
    component.initialValue = product;
    component.selectedProduct = product;
    component.isSelected = true;

    component.clearSearch();

    expect(autocomplete.clear).toHaveBeenCalledOnce();
    expect([component.initialValue, component.selectedProduct, component.isSelected])
      .toEqual([null, null, false]);
  });

  it('emits one independent other product for every explicit selection', () => {
    const outputs: Product[] = [];
    component.productSelected.subscribe(product => outputs.push(product));

    component.onAddAsOther();
    component.onAddAsOther();

    expect(outputs).toHaveLength(2);
    expect(outputs[0]).toMatchObject({ id: 'other', name: 'Інше' });
    expect(outputs[0]).not.toBe(outputs[1]);
  });

  it('emits one new-product event per request and keeps selection events usable in a short viewport', () => {
    setViewport(300, 360);
    const add = vi.fn();
    const selected = vi.fn<(product: Product) => void>();
    const product = createProductFixture({ name: 'A'.repeat(240) });
    component.onAddProduct.subscribe(add);
    component.productSelected.subscribe(selected);

    component.addNewProduct();
    component.selectEvent(product);

    expect(add).toHaveBeenCalledOnce();
    expect(selected).toHaveBeenCalledOnce();
    expect(selected).toHaveBeenCalledWith(product);
  });
});
