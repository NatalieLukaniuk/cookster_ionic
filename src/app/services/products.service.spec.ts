import { TestBed } from '@angular/core/testing';
import { config } from 'rxjs';
import { describe, beforeEach, expect, it, vi } from 'vitest';

import { ProductsApiService } from './products-api.service';
import { ProductsService } from './products.service';
import { UiService } from './ui.service';
import {
  createProductFixture,
  createProductsApiServiceMock,
  createUiServiceMock,
} from 'src/testing/mocks';

describe('ProductsService state persistence', () => {
  let service: ProductsService;
  let api: ReturnType<typeof createProductsApiServiceMock>;
  let ui: ReturnType<typeof createUiServiceMock>;

  beforeEach(() => {
    api = createProductsApiServiceMock();
    ui = createUiServiceMock();
    TestBed.configureTestingModule({
      providers: [
        ProductsService,
        { provide: ProductsApiService, useValue: api },
        { provide: UiService, useValue: ui },
      ],
    });
    service = TestBed.inject(ProductsService);
  });

  it('keeps initial cached state while loading, then reverses records and marks them loaded', () => {
    const first = createProductFixture({ id: 'ignored-1', name: 'Zulu' });
    const second = createProductFixture({ id: 'ignored-2', name: 'Alpha' });
    const next = vi.fn();
    const complete = vi.fn();

    service.loadProducts().subscribe({ next, complete });

    expect(service.getProducts()).toEqual([]);
    expect(service.getIsProductsLoaded()).toBe(false);
    api.products$.next({ first, second });
    expect(next).toHaveBeenCalledWith([
      { ...second, id: 'second' },
      { ...first, id: 'first' },
    ]);
    expect(service.getProducts()).toEqual([
      { ...second, id: 'second' },
      { ...first, id: 'first' },
    ]);
    expect(service.getIsProductsLoaded()).toBe(true);
    expect(complete).toHaveBeenCalledOnce();
  });

  it('sorts the cached array by name in place and preserves the ingredient queue', () => {
    api.products$.subscribe();
    const zulu = createProductFixture({ id: 'zulu', name: 'Zulu' });
    const alpha = createProductFixture({ id: 'alpha', name: 'Alpha' });
    const load$ = service.loadProducts();
    load$.subscribe();
    api.products$.next({ zulu, alpha });

    expect(service.getSortedProducts()).toEqual([alpha, zulu]);
    expect(service.getProducts()).toEqual([alpha, zulu]);
    expect(service.getIngredientsToAdd()).toEqual([]);
  });

  it('stores an empty collection and marks it loaded on a successful empty response', () => {
    service.loadProducts().subscribe();

    api.products$.next({});
    api.products$.complete();

    expect(service.getProducts()).toEqual([]);
    expect(service.getIsProductsLoaded()).toBe(true);
  });

  it('returns an empty fallback and reports a load rejection without replacing cached state', () => {
    const existing = createProductFixture({ id: 'existing' });
    const values: unknown[] = [];
    service.loadProducts().subscribe(value => values.push(value));
    api.products$.next({ existing });

    const rejected = new Error('offline');
    service.loadProducts().subscribe(value => values.push(value));
    api.products$.error(rejected);

    expect(values.at(-1)).toEqual([]);
    expect(service.getProducts()).toEqual([existing]);
    expect(service.getIsProductsLoaded()).toBe(true);
    expect(ui.setError).toHaveBeenCalledWith('Не вдалось завантажити продукти з базиoffline');
  });

  it('prepends a generated ID only after add emits and supports repeated and new IDs', () => {
    const original = createProductFixture({ id: 'original' });
    service.loadProducts().subscribe();
    api.products$.next({ original });
    const first = { name: 'New product' };
    const second = createProductFixture({ id: 'duplicate', name: 'Duplicate' });

    service.addNewProduct(first);
    service.addNewProduct(second);

    expect(ui.setIsLoadingTrue).toHaveBeenCalledTimes(2);
    expect(service.getProducts()).toEqual([original]);
    api.addProduct$.next({ name: 'new-id' });
    expect(service.getProducts()).toEqual([
      { ...second, id: 'new-id' },
      { name: 'New product', id: 'new-id' },
      original,
    ]);
    expect(ui.setIsLoadingFalse).toHaveBeenCalledTimes(2);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Duplicate додано');
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('New product додано');
  });

  it('updates every matching duplicate only after the update emits', () => {
    const other = createProductFixture({ id: 'other', name: 'Other' });
    service.loadProducts().subscribe();
    api.products$.next({ other });
    service.addNewProduct({ name: 'Old one' });
    service.addNewProduct({ name: 'Old two' });
    api.addProduct$.next({ name: 'same' });
    ui.setIsLoadingTrue.mockClear();
    ui.setIsLoadingFalse.mockClear();
    ui.showSuccessMessage.mockClear();
    const update = createProductFixture({ id: 'same', name: 'Updated' });
    const result: Array<unknown> = [];

    service.updateProduct(update).subscribe(value => result.push(value));

    expect(service.getProducts().map(product => product.name)).toEqual(['Old two', 'Old one', 'Other']);
    expect(ui.setIsLoadingTrue).toHaveBeenCalledOnce();
    api.updateProduct$.next(update);
    expect(result).toEqual([update]);
    expect(service.getProducts().map(product => product.name)).toEqual(['Updated', 'Updated', 'Other']);
    expect(ui.setIsLoadingFalse).toHaveBeenCalledOnce();
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Updated оновлено');
  });

  it('does not insert an update whose ID is absent from the cache', () => {
    const existing = createProductFixture({ id: 'existing' });
    service.loadProducts().subscribe();
    api.products$.next({ existing });
    const update = createProductFixture({ id: 'missing', name: 'Missing' });

    service.updateProduct(update).subscribe();
    api.updateProduct$.next(update);

    expect(service.getProducts()).toEqual([existing]);
  });

  it('clears loading and returns null on update rejection without changing the cache', () => {
    const existing = createProductFixture({ id: 'existing' });
    service.loadProducts().subscribe();
    api.products$.next({ existing });
    const result: Array<unknown> = [];

    service.updateProduct(existing).subscribe({ next: value => result.push(value) });
    api.updateProduct$.error(new Error('denied'));

    expect(result).toEqual([null]);
    expect(service.getProducts()).toEqual([existing]);
    expect(ui.setIsLoadingFalse).toHaveBeenCalledOnce();
    expect(ui.setError).toHaveBeenCalledWith('Не вдалось оновити продукт: denied');
  });

  it('leaves loading active and cached products unchanged when adding is rejected', async () => {
    const existing = createProductFixture({ id: 'existing' });
    service.loadProducts().subscribe();
    api.products$.next({ existing });
    const unhandled: unknown[] = [];
    const previousHandler = config.onUnhandledError;
    config.onUnhandledError = error => unhandled.push(error);

    try {
      service.addNewProduct({ name: 'Rejected' });
      api.addProduct$.error(new Error('add offline'));
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(service.getProducts()).toEqual([existing]);
      expect(ui.isLoading()).toBe(true);
      expect(ui.setIsLoadingFalse).not.toHaveBeenCalled();
      expect(ui.setError).not.toHaveBeenCalled();
      expect(unhandled).toHaveLength(1);
    } finally {
      config.onUnhandledError = previousHandler;
    }
  });
});
