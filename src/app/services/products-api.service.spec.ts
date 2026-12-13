import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { createHttpClientMock, createProductFixture } from 'src/testing/mocks';
import { ProductsApiService } from './products-api.service';

describe('ProductsApiService HTTP contract', () => {
  let http: ReturnType<typeof createHttpClientMock>;
  let service: ProductsApiService;

  beforeEach(() => {
    http = createHttpClientMock();
    service = new ProductsApiService(http as unknown as HttpClient);
  });

  it('posts a product unchanged to the collection endpoint', async () => {
    const product = createProductFixture();
    const response = { name: 'product-key' };
    const response$ = of(response);
    http.setResponse('post', response$);

    const result$ = service.addProduct(product);

    expect(http.post).toHaveBeenCalledOnce();
    expect(http.post).toHaveBeenCalledWith(`${service.url}.json`, product);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(response);
  });

  it('deletes by the product ID without URL escaping or a request body', async () => {
    const product = createProductFixture({ id: 'product/with spaces?#' });
    const response$ = of(null);
    http.setResponse('delete', response$);

    const result$ = service.deleteProduct(product);

    expect(http.delete).toHaveBeenCalledOnce();
    expect(http.delete).toHaveBeenCalledWith(`${service.url}/${product.id}.json`);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBeNull();
  });

  it('gets the product collection and preserves empty results', async () => {
    const response$ = of([]);
    http.setResponse('get', response$);

    const result$ = service.getProducts();

    expect(http.get).toHaveBeenCalledOnce();
    expect(http.get).toHaveBeenCalledWith(`${service.url}.json`);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toEqual([]);
  });

  it('patches the full product object at the raw supplied ID', async () => {
    const id = 'product/raw/id?mode=edit';
    const product = createProductFixture({ id: 'stored-product-id', name: 'Updated product' });
    const response$ = of(product);
    http.setResponse('patch', response$);

    const result$ = service.updateProduct(id, product);

    expect(http.patch).toHaveBeenCalledOnce();
    expect(http.patch).toHaveBeenCalledWith(`${service.url}/${id}.json`, product);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(product);
  });

  it('passes through null backend collections', async () => {
    const response$ = of(null);
    http.setResponse('get', response$);

    const result$ = service.getProducts();

    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBeNull();
  });

  it('propagates backend errors unchanged without retrying internally', async () => {
    const error = new HttpErrorResponse({ status: 500, statusText: 'Backend failure' });
    const error$ = throwError(() => error);
    http.setResponse('get', error$);

    const result$ = service.getProducts();

    expect(result$).toBe(error$);
    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(http.get).toHaveBeenCalledOnce();
  });
});
