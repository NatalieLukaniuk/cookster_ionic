import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  createHttpClientMock,
  createUserFixture,
  createUserMappingFixture,
} from 'src/testing/mocks';
import { AuthApiService } from './auth-api.service';

describe('AuthApiService HTTP contract', () => {
  let http: ReturnType<typeof createHttpClientMock>;
  let service: AuthApiService;

  beforeEach(() => {
    http = createHttpClientMock();
    service = new AuthApiService(http as unknown as HttpClient);
  });

  it('posts a user without transforming the payload', async () => {
    const user = createUserFixture({ img: 'avatar.png' });
    const response = { name: 'firebase-user-key' };
    const response$ = of(response);
    http.setResponse('post', response$);

    const result$ = service.addUser(user);

    expect(http.post).toHaveBeenCalledOnce();
    expect(http.post).toHaveBeenCalledWith(`${service.url}.json`, user);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(response);
  });

  it('patches a user at the raw ID and preserves the update object', async () => {
    const id = 'user/with spaces?#';
    const update = createUserFixture({ email: 'updated@example.com' });
    const response$ = of(update);
    http.setResponse('patch', response$);

    const result$ = service.updateUser(id, update);

    expect(http.patch).toHaveBeenCalledOnce();
    expect(http.patch).toHaveBeenCalledWith(`${service.url}/${id}.json`, update);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(update);
  });

  it('gets the user mapping list from its dedicated endpoint', async () => {
    const users = [createUserMappingFixture()];
    const response$ = of(users);
    http.setResponse('get', response$);

    const result$ = service.getAllUsers();

    expect(http.get).toHaveBeenCalledOnce();
    expect(http.get).toHaveBeenCalledWith(service.allUsers);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(users);
  });

  it('puts the complete mapping array without reordering or cloning it', async () => {
    const mappings = [
      createUserMappingFixture(),
      createUserMappingFixture({
        cooksterId: 'user-2',
        firebaseId: 'firebase-user-2',
        email: 'second@example.com',
      }),
    ];
    const response$ = of(mappings);
    http.setResponse('put', response$);

    const result$ = service.addNewUser(mappings);

    expect(http.put).toHaveBeenCalledOnce();
    expect(http.put).toHaveBeenCalledWith(service.allUsers, mappings);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(mappings);
  });

  it('gets one user using an unescaped cookster ID', async () => {
    const id = 'mapped/user id?query=true';
    const user = createUserFixture({ id });
    const response$ = of(user);
    http.setResponse('get', response$);

    const result$ = service.getUser(id);

    expect(http.get).toHaveBeenCalledOnce();
    expect(http.get).toHaveBeenCalledWith(`${service.url}/${id}.json`);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(user);
  });

  it('passes through empty mapping lists and null backend values', async () => {
    const empty$ = of([]);
    http.setResponse('get', empty$);
    const emptyResult$ = service.getAllUsers();
    expect(emptyResult$).toBe(empty$);
    await expect(firstValueFrom(emptyResult$)).resolves.toEqual([]);

    const null$ = of(null);
    http.setResponse('get', null$);
    const nullResult$ = service.getUser('missing-user');
    expect(nullResult$).toBe(null$);
    await expect(firstValueFrom(nullResult$)).resolves.toBeNull();
  });

  it('propagates backend errors unchanged and leaves retrying to consumers', async () => {
    const error = new HttpErrorResponse({ status: 503, statusText: 'Unavailable' });
    const error$ = throwError(() => error);
    http.setResponse('get', error$);

    const result$ = service.getUser('offline-user');

    expect(result$).toBe(error$);
    expect(http.get).toHaveBeenCalledOnce();
    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(http.get).toHaveBeenCalledOnce();
  });
});
