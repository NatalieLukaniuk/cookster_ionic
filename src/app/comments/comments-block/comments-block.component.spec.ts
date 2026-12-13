import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  IonModal: class IonModal {},
}));

import { CommonModule } from '@angular/common';
import { Component, ContentChild, CUSTOM_ELEMENTS_SCHEMA, signal, TemplateRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Subject, throwError } from 'rxjs';

import { Comment } from 'src/app/models/comments.models';
import { CommentsService } from 'src/app/comments/comments.service';
import { DialogsService } from 'src/app/services/dialogs.service';
import { UserDataService } from 'src/app/services/user-data.service';
import {
  createCommentThreadFixture,
  createCommentsServiceMock,
  createDialogsServiceMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { CommentsBlockComponent } from './comments-block.component';

@Component({
  selector: 'ion-modal',
  template: '<ng-container [ngTemplateOutlet]="content"></ng-container>',
})
class IonModalContentStub {
  @ContentChild(TemplateRef) content: TemplateRef<unknown> | null = null;
}

describe('CommentsBlockComponent composed thread', () => {
  let fixture: ComponentFixture<CommentsBlockComponent>;
  let component: CommentsBlockComponent;
  let commentsState: ReturnType<typeof signal<Comment[] | null>>;
  let comments: ReturnType<typeof createCommentsServiceMock>;
  let dialogs: ReturnType<typeof createDialogsServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(async () => {
    commentsState = signal<Comment[] | null>(createCommentThreadFixture());
    comments = createCommentsServiceMock({
      getComments: commentsState.asReadonly(),
      getCommentsByRecipyId: vi.fn((id: string, all: Comment[]) => all.filter(item => item.recipyId === id)),
      buildCommentsTree: vi.fn((all: Comment[]) => {
        const [parent, child] = all;
        return parent && child ? [{ ...parent, children: [child] }] : all;
      }),
    });
    dialogs = createDialogsServiceMock();
    userData = createUserDataServiceMock();
    await TestBed.configureTestingModule({
      declarations: [CommentsBlockComponent, IonModalContentStub],
      imports: [CommonModule, FormsModule],
      providers: [
        { provide: CommentsService, useValue: comments },
        { provide: DialogsService, useValue: dialogs },
        { provide: UserDataService, useValue: userData },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(CommentsBlockComponent);
    fixture.componentRef.setInput('recipyId', 'recipe-1');
    component = fixture.componentInstance;
  });

  afterEach(() => fixture.destroy());

  it('derives nested replies, count, and long body from cached comment state', () => {
    fixture.detectChanges();

    const tree = component.$commentsTree();
    expect(component.$totalComments()).toBe(2);
    expect(component.commentsText).toBe('коментарі');
    expect(tree[0]?.children?.[0]?.id).toBe('child-comment');
    expect(tree[0]?.text.length).toBeGreaterThan(200);
    expect(fixture.nativeElement.querySelectorAll('app-comment')).toHaveLength(2);
  });

  it('renders the empty state and updates pluralization from cached arrays', () => {
    commentsState.set([]);
    fixture.detectChanges();

    expect(component.$totalComments()).toBe(0);
    expect(component.commentsText).toBe('коментарів');
    expect(fixture.nativeElement.querySelector('.no-comments')).not.toBeNull();
  });

  it('opens and closes only component modal state and focuses its owned textarea', () => {
    const focus = vi.fn();
    component.textarea = { setFocus: focus };

    component.setOpen(true);
    component.onModalPresented();
    component.setOpen(false);

    expect(component.isModalOpen).toBe(false);
    expect(focus).toHaveBeenCalledOnce();
  });

  it('saves one reply and clears its local fields only after success', () => {
    const response = new Subject<{ name: string }>();
    comments.addComment = vi.fn(() => response.asObservable()) as never;
    userData.setCurrentUser(createUserFixture({ email: 'owner@example.com' }));
    component.text = 'A complete reply';
    component.replyTo = 'parent-comment';

    component.saveComment();

    expect(comments.addComment).toHaveBeenCalledOnce();
    expect(comments.addComment).toHaveBeenCalledWith(expect.objectContaining({
      author: 'owner@example.com',
      recipyId: 'recipe-1',
      text: 'A complete reply',
      parentCommentId: 'parent-comment',
    }));
    expect(component.text).toBe('A complete reply');
    expect(component.replyTo).toBe('parent-comment');
    expect(component.isCommentPending).toBe(true);

    response.next({ name: 'new-comment' });

    expect(component.text).toBe('');
    expect(component.replyTo).toBeNull();
    expect(component.isCommentPending).toBe(false);
  });

  it('restores the visible draft and reply target after submit failure and prevents duplicates while pending', () => {
    const failure = new Subject<{ name: string }>();
    comments.addComment = vi.fn(() => failure.asObservable()) as never;
    userData.setCurrentUser(createUserFixture({ email: 'owner@example.com' }));
    component.text = 'Retryable long comment';
    component.replyTo = 'parent-comment';

    component.saveComment();
    component.saveComment();
    failure.error(new Error('offline'));

    expect(comments.addComment).toHaveBeenCalledOnce();
    expect(component.text).toBe('Retryable long comment');
    expect(component.replyTo).toBe('parent-comment');
    expect(component.isCommentPending).toBe(false);
  });

  it('does not save while logged out or without a selected recipe', () => {
    component.text = 'Visible draft';
    component.saveComment();
    expect(comments.addComment).not.toHaveBeenCalled();

    userData.setCurrentUser(createUserFixture());
    fixture.componentRef.setInput('recipyId', '');
    component.saveComment();
    expect(comments.addComment).not.toHaveBeenCalled();
  });

  it('identifies the active reply and canceling refocuses the owned textarea', () => {
    const focus = vi.fn();
    component.textarea = { setFocus: focus };
    component.onReplyTo('parent-comment');
    component.selectedComment = 'parent-comment';

    expect(component.isReply('parent-comment')).toBe(true);
    component.cancelReplyTo();

    expect(component.replyTo).toBeNull();
    expect(component.isReply('parent-comment')).toBe(false);
    expect(focus).toHaveBeenCalledTimes(2);
  });

  it('selects only the current user comment and can cancel selection', () => {
    userData.setCurrentUser(createUserFixture({ email: 'owner@example.com' }));

    component.onLongPress('parent-comment', 'other@example.com');
    expect(component.selectedComment).toBeNull();
    component.onLongPress('parent-comment', 'owner@example.com');
    expect(component.selectedComment).toBe('parent-comment');
    component.cancelSelection();
    expect(component.selectedComment).toBeNull();
  });

  it('keeps another selection active when long press occurs during reply mode', () => {
    userData.setCurrentUser(createUserFixture({ email: 'owner@example.com' }));
    component.replyTo = 'child-comment';
    component.selectedComment = 'parent-comment';

    component.onLongPress('child-comment', 'owner@example.com');

    expect(component.selectedComment).toBe('parent-comment');
  });

  it('deletes after confirmation and clears selection only on success', async () => {
    const deletion = new Subject<void>();
    comments.deleteComment = vi.fn(() => deletion.asObservable()) as never;
    component.selectedComment = 'parent-comment';

    component.deleteComment('parent-comment');
    await Promise.resolve();

    expect(dialogs.openConfirmationDialog).toHaveBeenCalledWith('Видалити коментар?', 'Ця дія незворотня');
    expect(comments.deleteComment).toHaveBeenCalledWith('parent-comment');
    expect(component.selectedComment).toBe('parent-comment');

    deletion.next();
    expect(component.selectedComment).toBeNull();
  });

  it('restores selection when delete service or confirmation fails', async () => {
    component.selectedComment = 'parent-comment';
    comments.deleteComment = vi.fn(() => throwError(() => new Error('offline'))) as never;

    component.deleteComment('parent-comment');
    await Promise.resolve();
    expect(component.selectedComment).toBe('parent-comment');

    dialogs.openConfirmationDialog.mockRejectedValueOnce(new Error('dialog failed'));
    component.deleteComment('parent-comment');
    await Promise.resolve();
    await Promise.resolve();
    expect(component.selectedComment).toBe('parent-comment');
  });

  it('clears selection when delete confirmation is canceled', async () => {
    dialogs.setConfirmationResult(false);
    component.selectedComment = 'parent-comment';

    component.deleteComment('parent-comment');
    await Promise.resolve();

    expect(comments.deleteComment).not.toHaveBeenCalled();
    expect(component.selectedComment).toBeNull();
  });

  it('unsubscribes pending comment work and completes cleanup on destroy', () => {
    const response = new Subject<{ name: string }>();
    comments.addComment = vi.fn(() => response.asObservable()) as never;
    userData.setCurrentUser(createUserFixture());
    component.text = 'Pending on destroy';
    component.saveComment();

    fixture.destroy();
    response.next({ name: 'late' });

    expect(component.text).toBe('Pending on destroy');
    expect(component.destroyed$.isStopped).toBe(true);
  });
});
