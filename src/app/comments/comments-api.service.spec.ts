import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { createCommentFixture, createHttpClientMock } from 'src/testing/mocks';
import { CommentsApiService } from './comments-api.service';

describe('CommentsApiService HTTP contract', () => {
  let http: ReturnType<typeof createHttpClientMock>;
  let service: CommentsApiService;

  beforeEach(() => {
    http = createHttpClientMock();
    service = new CommentsApiService(http as unknown as HttpClient);
  });

  it('posts a comment unchanged to the collection endpoint', async () => {
    const comment = createCommentFixture({ text: 'Keep this exact text' });
    const response = { name: 'comment-key' };
    const response$ = of(response);
    http.setResponse('post', response$);

    const result$ = service.addComment(comment);

    expect(http.post).toHaveBeenCalledOnce();
    expect(http.post).toHaveBeenCalledWith(`${service.url}.json`, comment);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(response);
  });

  it('deletes by the raw supplied comment ID without a request body', async () => {
    const id = 'comment/with spaces?#';
    const response$ = of(null);
    http.setResponse('delete', response$);

    const result$ = service.deleteComment(id);

    expect(http.delete).toHaveBeenCalledOnce();
    expect(http.delete).toHaveBeenCalledWith(`${service.url}/${id}.json`);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBeNull();
  });

  it('gets the comments collection and preserves empty results', async () => {
    const response$ = of([]);
    http.setResponse('get', response$);

    const result$ = service.getComments();

    expect(http.get).toHaveBeenCalledOnce();
    expect(http.get).toHaveBeenCalledWith(`${service.url}.json`);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toEqual([]);
  });

  it('patches at the raw supplied ID with the complete comment payload', async () => {
    const id = 'comment/raw/id?mode=edit';
    const comment = createCommentFixture({ id: 'different-comment-id', editedOn: new Date(0) });
    const response$ = of(comment);
    http.setResponse('patch', response$);

    const result$ = service.updateComment(id, comment);

    expect(http.patch).toHaveBeenCalledOnce();
    expect(http.patch).toHaveBeenCalledWith(`${service.url}/${id}.json`, comment);
    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBe(comment);
  });

  it('passes through null backend comment collections', async () => {
    const response$ = of(null);
    http.setResponse('get', response$);

    const result$ = service.getComments();

    expect(result$).toBe(response$);
    await expect(firstValueFrom(result$)).resolves.toBeNull();
  });

  it('propagates backend errors unchanged without retrying internally', async () => {
    const error = new HttpErrorResponse({ status: 0, statusText: 'Unknown error' });
    const error$ = throwError(() => error);
    http.setResponse('get', error$);

    const result$ = service.getComments();

    expect(result$).toBe(error$);
    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(http.get).toHaveBeenCalledOnce();
  });
});
