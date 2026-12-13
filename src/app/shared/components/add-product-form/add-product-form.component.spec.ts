import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { vi } from 'vitest';

import { MeasuringUnit, MeasuringUnitText, ProductType, ProductTypeText } from 'src/app/models/recipies.models';
import { ProductsService } from 'src/app/services/products.service';
import { UiService } from 'src/app/services/ui.service';
import { createProductsServiceMock, createUiServiceMock } from 'src/testing/mocks';
import { AddProductFormComponent } from './add-product-form.component';

describe('AddProductFormComponent', () => {
  let fixture: ComponentFixture<AddProductFormComponent>;
  let component: AddProductFormComponent;
  let products: ReturnType<typeof createProductsServiceMock>;

  const populateValidForm = () => component.productForm.setValue({
    name: 'Sparse product',
    density: '0.75',
    grInOneItem: '12.5',
    calories: '99.5',
    defaultUnit: MeasuringUnit.item,
    type: ProductType.hardItem,
    sizeChangeCoef: '1.25',
  });

  beforeEach(async () => {
    products = createProductsServiceMock();
    await TestBed.configureTestingModule({
      declarations: [AddProductFormComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: ProductsService, useValue: products },
        { provide: UiService, useValue: createUiServiceMock() },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    })
      .overrideComponent(AddProductFormComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(AddProductFormComponent);
    fixture.detectChanges();
    component = fixture.componentInstance;
  });

  it('initializes all current fields as required and exposes every unit/type label', () => {
    expect(Object.keys(component.productForm.controls)).toEqual([
      'name', 'density', 'grInOneItem', 'calories', 'defaultUnit', 'type', 'sizeChangeCoef',
    ]);
    expect(component.productForm.invalid).toBe(true);
    expect(Object.values(component.productForm.controls).every(control => control.errors?.['required'])).toBe(true);
    expect(component.measuringUnits.every(unit => component.getMeasuringUnitText(unit) === MeasuringUnitText[unit])).toBe(true);
    expect(component.productTypes.every(type => component.getProductTypeText(type) === ProductTypeText[type])).toBe(true);
  });

  it.each([0, -1, 0.001, 1_000_000])('preserves the current required-only behavior for numeric boundary %s', value => {
    populateValidForm();
    component.productForm.patchValue({ density: value, grInOneItem: value, calories: value, sizeChangeCoef: value });

    expect(component.productForm.valid).toBe(true);
  });

  it('does not submit or emit while the form is invalid', async () => {
    const emitted = vi.fn();
    component.productAdded.subscribe(emitted);

    await component.submit();

    expect(products.addNewProduct).not.toHaveBeenCalled();
    expect(emitted).not.toHaveBeenCalled();
  });

  it('submits a numeric payload once, resets the form, and emits completion', async () => {
    const emitted = vi.fn();
    component.productAdded.subscribe(emitted);
    populateValidForm();

    await component.submit();

    expect(products.addNewProduct).toHaveBeenCalledOnce();
    expect(products.addNewProduct).toHaveBeenCalledWith({
      name: 'Sparse product', density: 0.75, grInOneItem: 12.5, calories: 99.5,
      defaultUnit: MeasuringUnit.item, type: ProductType.hardItem, sizeChangeCoef: 1.25,
    });
    expect(component.productForm.invalid).toBe(true);
    expect(component.isSubmitting).toBe(false);
    expect(emitted).toHaveBeenCalledOnce();
  });

  it('clear resets without calling the service and keeps its existing output contract', () => {
    const emitted = vi.fn();
    component.productAdded.subscribe(emitted);
    populateValidForm();

    component.clearForm();

    expect(products.addNewProduct).not.toHaveBeenCalled();
    expect(component.productForm.value).toEqual({
      name: '', density: '', grInOneItem: '', calories: '', defaultUnit: '', type: '', sizeChangeCoef: '',
    });
    expect(emitted).toHaveBeenCalledOnce();
  });

  it('blocks duplicate clicks while the service write is pending', async () => {
    let resolveWrite!: () => void;
    const pending = new Promise<void>(resolve => { resolveWrite = resolve; });
    products.addNewProduct.mockImplementation(() => pending as unknown as void);
    populateValidForm();

    const first = component.submit();
    await component.submit();

    expect(products.addNewProduct).toHaveBeenCalledOnce();
    expect(component.isSubmitting).toBe(true);
    expect(component.productForm.controls['name'].value).toBe('Sparse product');

    resolveWrite();
    await first;
  });

  it('keeps form values and does not emit when persistence rejects', async () => {
    const emitted = vi.fn();
    const failure = new Error('offline');
    component.productAdded.subscribe(emitted);
    products.addNewProduct.mockImplementation(() => Promise.reject(failure) as unknown as void);
    populateValidForm();
    const entered = structuredClone(component.productForm.value);

    await expect(component.submit()).rejects.toThrow(failure);

    expect(component.productForm.value).toEqual(entered);
    expect(component.isSubmitting).toBe(false);
    expect(emitted).not.toHaveBeenCalled();
  });
});
