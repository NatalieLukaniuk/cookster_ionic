import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { config, of, throwError } from 'rxjs';
import { Product } from 'src/app/models/recipies.models';
import { ProductsService } from 'src/app/services/products.service';
import { UiService } from 'src/app/services/ui.service';
import { TableService } from '../../services/table.service';
import {
  createProductFixture,
  createLongRunScriptMock,
  createProductsServiceMock,
  createTableServiceMock,
  createUiServiceMock,
} from 'src/testing/mocks';
import { ProductsComponent } from './products.component';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../services/table.service', () => ({
  TableService: class TableService {},
}));

describe('ProductsComponent', () => {
  let component: ProductsComponent;
  let fixture: ComponentFixture<ProductsComponent>;
  let productsService: ReturnType<typeof createProductsServiceMock>;
  let uiService: ReturnType<typeof createUiServiceMock>;
  let tableService: ReturnType<typeof createTableServiceMock>;

  beforeEach(async () => {
    productsService = createProductsServiceMock();
    uiService = createUiServiceMock();
    tableService = createTableServiceMock();
    await TestBed.configureTestingModule({
      declarations: [ProductsComponent],
      providers: [
        { provide: ProductsService, useValue: productsService },
        { provide: UiService, useValue: uiService },
        { provide: TableService, useValue: tableService },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    fixture = TestBed.createComponent(ProductsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('creates the page and builds table data from the cached product signal', () => {
    const products = [createProductFixture({ id: 'flour' })];
    productsService.products.set(products);

    expect(component.$products()).toEqual(products);
    expect(component.productsTableData()).toEqual([]);
    expect(tableService.buildProductsTable).toHaveBeenLastCalledWith(products);
  });

  it('copies a product and sets its size-change coefficient to one', () => {
    const product = createProductFixture({ sizeChangeCoef: 0.75 });

    const update = component.updateScript(product);

    expect(update).toEqual({ ...product, sizeChangeCoef: 1 });
    expect(update).not.toBe(product);
    expect(product.sizeChangeCoef).toBe(0.75);
  });

  it('does no scheduled work for an empty list', () => {
    const timerCount = vi.getTimerCount();
    component.runUpdate();

    expect(vi.getTimerCount()).toBe(timerCount);
    expect(productsService.updateProduct).not.toHaveBeenCalled();
  });

  it('recursively updates only products without a size coefficient, then stops', async () => {
    const first = createProductFixture({ id: 'first', name: 'First', sizeChangeCoef: 0 });
    const unchanged = createProductFixture({ id: 'unchanged', sizeChangeCoef: 1 });
    const last = createProductFixture({ id: 'last', name: 'Last', sizeChangeCoef: 0 });
    const products: Product[] = [first, unchanged, last];
    productsService.products.set(products);
    productsService.updateProduct.mockImplementation(product => of(product));
    const updateScriptMock = createLongRunScriptMock(component.updateScript.bind(component));
    vi.spyOn(component, 'updateScript').mockImplementation(updateScriptMock);

    component.runUpdate();
    expect(productsService.updateProduct).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1000);
    expect(updateScriptMock).toHaveBeenCalledTimes(1);
    expect(productsService.updateProduct).toHaveBeenCalledTimes(1);
    expect(productsService.updateProduct).toHaveBeenNthCalledWith(1, {
      ...first,
      sizeChangeCoef: 1,
    });
    expect(uiService.showSuccessMessage).toHaveBeenCalledWith('First has been updated');

    await vi.advanceTimersByTimeAsync(1000);
    expect(updateScriptMock).toHaveBeenCalledTimes(1);
    expect(productsService.updateProduct).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);
    expect(updateScriptMock).toHaveBeenCalledTimes(2);
    expect(productsService.updateProduct).toHaveBeenCalledTimes(2);
    expect(productsService.updateProduct).toHaveBeenNthCalledWith(2, {
      ...last,
      sizeChangeCoef: 1,
    });
    expect(uiService.showSuccessMessage).toHaveBeenCalledWith('Last has been updated');

    await vi.advanceTimersByTimeAsync(5000);
    expect(productsService.updateProduct).toHaveBeenCalledTimes(2);
    expect(updateScriptMock).toHaveBeenCalledTimes(2);
  });

  it('continues past an observable error without showing success or toggling loading for that product', async () => {
    const failure = new Error('Update failed');
    const products = [
      createProductFixture({ id: 'failed', name: 'Failed', sizeChangeCoef: 0 }),
      createProductFixture({ id: 'success', name: 'Success', sizeChangeCoef: 0 }),
    ];
    productsService.products.set(products);
    productsService.updateProduct
      .mockReturnValueOnce(throwError(() => failure))
      .mockReturnValueOnce(of(products[1]));
    const unhandledErrors: unknown[] = [];
    const previousHandler = config.onUnhandledError;
    config.onUnhandledError = error => unhandledErrors.push(error);

    try {
      component.runUpdate();
      await vi.advanceTimersByTimeAsync(2000);

      expect(unhandledErrors).toEqual([failure]);
      expect(productsService.updateProduct).toHaveBeenCalledTimes(2);
      expect(uiService.showSuccessMessage).toHaveBeenCalledTimes(1);
      expect(uiService.showSuccessMessage).toHaveBeenCalledWith('Success has been updated');
      expect(uiService.setIsLoadingTrue).not.toHaveBeenCalled();
      expect(uiService.setIsLoadingFalse).not.toHaveBeenCalled();
    } finally {
      config.onUnhandledError = previousHandler;
    }
  });
});
