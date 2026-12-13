import { TestBed } from '@angular/core/testing';
import { Observable, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Comment } from 'src/app/models/comments.models';
import {
  createCommentFixture,
  createCommentsApiServiceMock,
} from 'src/testing/mocks';
import { CommentsApiService } from './comments-api.service';
import { CommentsService } from './comments.service';

describe('CommentsService state persistence', () => {
  let service: CommentsService;
  let api: ReturnType<typeof createCommentsApiServiceMock>;

  beforeEach(() => {
    api = createCommentsApiServiceMock();
    TestBed.configureTestingModule({
      providers: [
        CommentsService,
        { provide: CommentsApiService, useValue: api },
      ],
    });
    service = TestBed.inject(CommentsService);
  });

  it('keeps comments pending, then maps record IDs while preserving the record order', () => {
    const first = createCommentFixture({ id: 'ignored-first', text: 'First' });
    const second = createCommentFixture({ id: 'ignored-second', text: 'Second' });

    service.loadComments();

    expect(service.getComments()).toBeNull();
    api.comments$.next({ first, second });
    api.comments$.complete();
    expect(service.getComments()).toEqual([
      { ...first, id: 'first' },
      { ...second, id: 'second' },
    ]);
  });

  it('normalizes null and empty responses to independent empty arrays', () => {
    service.loadComments();
    api.comments$.next(null);
    const first = service.getComments();
    expect(first).toEqual([]);

    const nextApi = createCommentsApiServiceMock();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [CommentsService, { provide: CommentsApiService, useValue: nextApi }],
    });
    const nextService = TestBed.inject(CommentsService);
    nextService.loadComments();
    nextApi.comments$.next({});
    expect(nextService.getComments()).toEqual([]);
    expect(nextService.getComments()).not.toBe(first);
  });

  it('uses the last completed concurrent request, regardless of which started last', () => {
    const older$ = new Subject<Record<string, Comment> | null>();
    const newer$ = new Subject<Record<string, Comment> | null>();
    const getComments = vi.fn<() => Observable<Record<string, Comment> | null>>()
      .mockReturnValueOnce(older$.asObservable())
      .mockReturnValueOnce(newer$.asObservable());
    TestBed.resetTestingModule();
    api = createCommentsApiServiceMock({ getComments });
    TestBed.configureTestingModule({
      providers: [CommentsService, { provide: CommentsApiService, useValue: api }],
    });
    service = TestBed.inject(CommentsService);
    const older = createCommentFixture({ text: 'Older request' });
    const newer = createCommentFixture({ text: 'Newer request' });

    service.loadComments();
    service.loadComments();
    newer$.next({ newer });
    expect(service.getComments()).toEqual([{ ...newer, id: 'newer' }]);
    older$.next({ older });
    older$.complete();

    expect(service.getComments()).toEqual([{ ...older, id: 'older' }]);
  });

  it('adds only after API next, assigns the generated ID, and leaves the prior array immutable', () => {
    const existing = createCommentFixture({ id: 'existing' });
    service.loadComments();
    api.comments$.next({ existing });
    const before = service.getComments();
    const toAdd = createCommentFixture({ id: 'client-id', text: 'New' });
    const emitted: unknown[] = [];

    service.addComment(toAdd).subscribe(value => emitted.push(value));
    expect(service.getComments()).toBe(before);
    api.addComment$.next({ name: 'server-id' });
    api.addComment$.complete();

    expect(emitted).toEqual([{ name: 'server-id' }]);
    expect(service.getComments()).toEqual([
      existing,
      { ...toAdd, id: 'server-id' },
    ]);
    expect(service.getComments()).not.toBe(before);
    expect(before).toEqual([existing]);
  });

  it('does not create a cache entry when adding to an unloaded cache', () => {
    service.addComment(createCommentFixture({ id: undefined })).subscribe();

    api.addComment$.next({ name: 'server-id' });
    api.addComment$.complete();

    expect(service.getComments()).toBeNull();
  });

  it('propagates add rejection and leaves cached comments unchanged', () => {
    const existing = createCommentFixture({ id: 'existing' });
    service.loadComments();
    api.comments$.next({ existing });
    const before = service.getComments();
    const error = new Error('add offline');
    const errors: unknown[] = [];

    service.addComment(createCommentFixture({ id: undefined })).subscribe({ error: value => errors.push(value) });
    api.addComment$.error(error);

    expect(errors).toEqual([error]);
    expect(service.getComments()).toBe(before);
  });

  it('deletes immutably only after API emission and tolerates an unloaded cache', () => {
    const first = createCommentFixture({ id: 'first' });
    const second = createCommentFixture({ id: 'second' });
    service.loadComments();
    api.comments$.next({ first, second });
    const before = service.getComments();

    service.deleteComment('first').subscribe();
    expect(service.getComments()).toBe(before);
    api.deleteComment$.next(null);
    api.deleteComment$.complete();

    expect(service.getComments()).toEqual([second]);
    expect(service.getComments()).not.toBe(before);
    expect(before).toEqual([first, second]);

    const nextApi = createCommentsApiServiceMock();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [CommentsService, { provide: CommentsApiService, useValue: nextApi }],
    });
    const nextService = TestBed.inject(CommentsService);
    nextService.deleteComment('missing').subscribe();
    nextApi.deleteComment$.next(null);
    expect(nextService.getComments()).toBeNull();
  });

  it('propagates delete rejection and preserves the cached array', () => {
    const existing = createCommentFixture({ id: 'existing' });
    service.loadComments();
    api.comments$.next({ existing });
    const before = service.getComments();
    const error = new Error('delete offline');
    const errors: unknown[] = [];

    service.deleteComment('existing').subscribe({ error: value => errors.push(value) });
    api.deleteComment$.error(error);

    expect(errors).toEqual([error]);
    expect(service.getComments()).toBe(before);
  });

  it('filters by recipe and builds the existing shallow parent/child tree with orphan fallback', () => {
    const root = createCommentFixture({ id: 'root', recipyId: 'recipe-1', text: 'Root' });
    const child = createCommentFixture({ id: 'child', parentCommentId: 'root', text: 'Child' });
    const grandchild = createCommentFixture({ id: 'grandchild', parentCommentId: 'child', text: 'Grandchild' });
    const orphan = createCommentFixture({ id: 'orphan', parentCommentId: 'missing', text: 'Orphan' });
    const other = createCommentFixture({ id: 'other', recipyId: 'recipe-2' });
    root.addedOn = new Date('2026-01-01T00:00:00Z');
    child.addedOn = new Date('2026-01-02T00:00:00Z');
    grandchild.addedOn = new Date('2026-01-03T00:00:00Z');
    orphan.addedOn = new Date('2026-01-04T00:00:00Z');

    expect(service.getCommentsByRecipyId('recipe-1', [root, child, other])).toEqual([root, child]);
    const tree = service.buildCommentsTree([root, child, grandchild, orphan]);
    expect(tree).toHaveLength(2);
    expect(tree[0]).toEqual({ ...root, children: [child, grandchild] });
    expect(tree[1]).toBe(orphan);
    expect(root.children).toBeUndefined();
  });

  it('characterizes moment ordering, including equal and invalid dates', () => {
    const earlier = createCommentFixture({ addedOn: new Date('2026-01-01T00:00:00Z') });
    const later = createCommentFixture({ addedOn: new Date('2026-02-01T00:00:00Z') });
    const equal = createCommentFixture({ addedOn: new Date(earlier.addedOn) });
    const invalid = createCommentFixture({ addedOn: new Date('invalid') });

    expect(service.sortCommentsByDate(earlier, later)).toBe(-1);
    expect(service.sortCommentsByDate(later, earlier)).toBe(1);
    expect(service.sortCommentsByDate(earlier, equal)).toBe(-1);
    expect(service.sortCommentsByDate(invalid, later)).toBe(-1);
  });
});
