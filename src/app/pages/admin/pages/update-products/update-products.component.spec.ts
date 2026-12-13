import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, UntypedFormControl } from '@angular/forms';
import { config, throwError } from 'rxjs';
import { AdminService } from '../../services/admin.service';
import { MeasuringUnit, MeasuringUnitText, ProductType, ProductTypeText } from 'src/app/models/recipies.models';
import { ProductsService } from 'src/app/services/products.service';
import {
  createAdminServiceMock,
  createProductFixture,
  createProductsServiceMock,
  emitUntypedFormControlEvent,
  emitUntypedFormGroupEvent,
} from 'src/testing/mocks';
import { UpdateProductsComponent } from './update-products.component';
import { describe, beforeEach, expect, it } from 'vitest';

describe('UpdateProductsComponent', () => {
  let component: UpdateProductsComponent;
  let fixture: ComponentFixture<UpdateProductsComponent>;
  let productsService: ReturnType<typeof createProductsServiceMock>;
  let adminService: ReturnType<typeof createAdminServiceMock>;

  beforeEach(async () => {
    productsService = createProductsServiceMock();
    adminService = createAdminServiceMock();
    await TestBed.configureTestingModule({
      declarations: [UpdateProductsComponent],
      imports: [CommonModule, ReactiveFormsModule],
      providers: [
        { provide: ProductsService, useValue: productsService },
        { provide: AdminService, useValue: adminService },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(UpdateProductsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates the page with the cached sorted product signal', () => {
    const products = [createProductFixture({ id: 'flour' })];
    productsService.sortedProducts.set(products);

    expect(component.$products()).toEqual(products);
    expect(component.selectedProduct).toBeNull();
  });

  it('returns no changes before selection and currently cannot submit without a form', () => {
    expect(component.detectChange(createProductFixture())).toEqual([]);
    expect(() => component.submit()).toThrow();
    expect(productsService.updateProduct).not.toHaveBeenCalled();
  });

  it('initializes the editable fields from the selected product', () => {
    const product = createProductFixture({
      calories: 220,
      defaultUnit: MeasuringUnit.ml,
      density: 0.9,
      grInOneItem: 15,
      name: 'Milk',
      type: ProductType.fluid,
      sizeChangeCoef: 1.2,
    });

    component.onProductSelected(product);

    expect(component.selectedProduct).toBe(product);
    expect(component.productForm.getRawValue()).toEqual({
      calories: 220,
      defaultUnit: MeasuringUnit.ml,
      density: 0.9,
      grInOneItem: 15,
      name: 'Milk',
      type: ProductType.fluid,
      sizeChangeCoef: 1.2,
    });
    expect(component.nochanges$.value).toBe(true);
  });

  it('tracks a single control change and reports the changed field', () => {
    const product = createProductFixture({ density: 1, grInOneItem: 0 });
    component.onProductSelected(product);

    const event = emitUntypedFormControlEvent(
      component.productForm.get('density') as UntypedFormControl,
      '1.5',
    );

    expect(event.control.value).toBe('1.5');
    expect(component.nochanges$.value).toBe(false);
    expect(component.detectChange(component.productForm.value)).toEqual([
      ['density', 1.5],
    ]);
  });

  it('emits typed form-group changes and detects unchanged values after comparison', () => {
    const product = createProductFixture({ grInOneItem: 0 });
    component.onProductSelected(product);

    const event = emitUntypedFormGroupEvent(component.productForm, {
      calories: product.calories,
      defaultUnit: product.defaultUnit,
      density: product.density,
      grInOneItem: product.grInOneItem,
      name: product.name,
      type: product.type,
      sizeChangeCoef: product.sizeChangeCoef,
    });

    expect(event.group).toBe(component.productForm);
    expect(component.nochanges$.value).toBe(true);
    expect(component.detectChange(component.productForm.value)).toEqual([]);
  });

  it('converts numeric form values and invokes both services on density change', () => {
    const product = createProductFixture({ density: 1, calories: 100, grInOneItem: 0 });
    component.onProductSelected(product);
    component.productForm.patchValue({ density: '1.75', calories: '120' });

    component.submit();

    expect(adminService.updateRecipiesOnDensityChange).toHaveBeenCalledWith(product, '1.75');
    expect(productsService.updateProduct).toHaveBeenCalledWith({
      id: product.id,
      calories: 120,
      defaultUnit: product.defaultUnit,
      density: 1.75,
      grInOneItem: product.grInOneItem,
      name: product.name,
      type: product.type,
      sizeChangeCoef: product.sizeChangeCoef,
    });
  });

  it('submits unchanged values when submit is called directly', () => {
    const product = createProductFixture({ grInOneItem: 0 });
    component.onProductSelected(product);

    component.submit();

    expect(adminService.updateRecipiesOnDensityChange).not.toHaveBeenCalled();
    expect(productsService.updateProduct).toHaveBeenCalledTimes(1);
    expect(productsService.updateProduct).toHaveBeenCalledWith({
      id: product.id,
      calories: product.calories,
      defaultUnit: product.defaultUnit,
      density: product.density,
      grInOneItem: product.grInOneItem,
      name: product.name,
      type: product.type,
      sizeChangeCoef: product.sizeChangeCoef,
    });
  });

  it('returns the configured unit and product-type labels', () => {
    expect(component.getMeasuringUnitText(MeasuringUnit.gr)).toBe(MeasuringUnitText[MeasuringUnit.gr]);
    expect(component.getProductTypeText(ProductType.fluid)).toBe(ProductTypeText[ProductType.fluid]);
  });

  it('reports an observable rejection through the current bare subscription', async () => {
    const product = createProductFixture();
    component.onProductSelected(product);
    const failure = new Error('Rejected');
    productsService.updateProduct.mockReturnValue(throwError(() => failure));
    const previousHandler = config.onUnhandledError;
    const capturedError = new Promise<unknown>(resolve => {
      config.onUnhandledError = resolve;
    });

    try {
      component.submit();
      await expect(capturedError).resolves.toBe(failure);
    } finally {
      config.onUnhandledError = previousHandler;
    }
  });
});
