import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  createHttpClientMock,
  createNewRecipeFixture,
  createRecipeFixture,
} from 'src/testing/mocks';
import { RecipiesApiService } from './recipies-api.service';

describe('RecipiesApiService HTTP contract', () => {
  let http: ReturnType<typeof createHttpClientMock>;
  let service: RecipiesApiService;

  beforeEach(() => {
    http = createHttpClientMock();
    service = new RecipiesApiService(http as unknown as HttpClient);
  });

  it('posts a new recipe payload unchanged', async () => {
    const recipe = createNewRecipeFixture();
    const response = { name: 'recipe-key' };
    const response$ = of(response);
    http.setResponse('post', response$);

    const result$ = service.addRecipy(recipe);

    expect(http.post).toHaveBeenCalledOnce();
    expect(http.post).toHaveBeenCalledWith(`${service.url}.json`, recipe);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(response);
  });

  it('patches a recipe at the raw ID with the supplied payload', async () => {
    const id = 'recipe/with spaces?#';
    const recipe = createRecipeFixture({ id: 'different-stored-id', name: 'Updated' });
    const response$ = of(recipe);
    http.setResponse('patch', response$);

    const result$ = service.updateRecipy(id, recipe);

    expect(http.patch).toHaveBeenCalledOnce();
    expect(http.patch).toHaveBeenCalledWith(`${service.url}/${id}.json`, recipe);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(recipe);
  });

  it('gets the recipe collection and preserves empty results', async () => {
    const response$ = of([]);
    http.setResponse('get', response$);

    const result$ = service.getRecipies();

    expect(http.get).toHaveBeenCalledOnce();
    expect(http.get).toHaveBeenCalledWith(`${service.url}.json`);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toEqual([]);
  });

  it('gets one recipe using an unescaped ID', async () => {
    const id = 'recipe/raw/id?preview=true';
    const recipe = createRecipeFixture({ id });
    const response$ = of(recipe);
    http.setResponse('get', response$);

    const result$ = service.getRecipyById(id);

    expect(http.get).toHaveBeenCalledOnce();
    expect(http.get).toHaveBeenCalledWith(`${service.url}/${id}.json`);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(recipe);
  });

  it('deletes by the raw supplied recipe ID', async () => {
    const id = 'recipe/delete/id#fragment';
    const response$ = of(null);
    http.setResponse('delete', response$);

    const result$ = service.deleteRecipy(id);

    expect(http.delete).toHaveBeenCalledOnce();
    expect(http.delete).toHaveBeenCalledWith(`${service.url}/${id}.json`);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBeNull();
  });

  it('serializes ingredient names as a JSON string on the existing backend path', async () => {
    const name = 'olive oil "extra"';
    const response = { name: 'ingredient-key' };
    const response$ = of(response);
    http.setResponse('post', response$);

    const result$ = service.saveToIngredientsToAddArray(name);

    expect(http.post).toHaveBeenCalledOnce();
    expect(http.post).toHaveBeenCalledWith(
      `${service.ingredsToAddUrl}.json`,
      JSON.stringify(name),
    );
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(response);
  });

  it('gets ingredients from the dedicated existing backend path', async () => {
    const ingredients = { 'ingredient-1': 'olive oil' };
    const response$ = of(ingredients);
    http.setResponse('get', response$);

    const result$ = service.getIngredientsToAdd();

    expect(http.get).toHaveBeenCalledOnce();
    expect(http.get).toHaveBeenCalledWith(`${service.ingredsToAddUrl}.json`);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(ingredients);
  });

  it('passes through null lists and empty ingredient results', async () => {
    const null$ = of(null);
    http.setResponse('get', null$);
    const nullResult$ = service.getRecipies();
    expect(nullResult$).toBe(null$);
    await expect(firstValueFrom(nullResult$)).resolves.toBeNull();

    const empty$ = of([]);
    http.setResponse('get', empty$);
    const emptyResult$ = service.getIngredientsToAdd();
    expect(emptyResult$).toBe(empty$);
    await expect(firstValueFrom(emptyResult$)).resolves.toEqual([]);
  });

  it('propagates backend errors unchanged without retrying internally', async () => {
    const error = new HttpErrorResponse({ status: 429, statusText: 'Rate limited' });
    const error$ = throwError(() => error);
    http.setResponse('get', error$);

    const result$ = service.getRecipies();

    expect(result$).toBe(error$);
    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(http.get).toHaveBeenCalledOnce();
  });
});
