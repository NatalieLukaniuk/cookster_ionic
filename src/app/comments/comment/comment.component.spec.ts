import { DatePipe } from '@angular/common';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createCommentFixture, setComponentInputs } from 'src/testing/mocks';
import { CommentComponent } from './comment.component';

describe('CommentComponent', () => {
  let fixture: ComponentFixture<CommentComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CommentComponent],
      schemas: [NO_ERRORS_SCHEMA],
    });
    fixture = TestBed.createComponent(CommentComponent);
  });

  it('renders the author, body, date, and reply action', () => {
    const comment = createCommentFixture({
      author: 'Ada',
      text: 'A useful comment',
      addedOn: new Date('2026-01-02T12:00:00.000Z'),
    });

    setComponentInputs(fixture, { comment, buttonText: 'Reply' });

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.author')?.textContent).toContain('Ada');
    expect(element.textContent).toContain('A useful comment');
    expect(element.textContent).toContain(new DatePipe('en-US').transform(comment.addedOn));
    expect(element.querySelector('ion-button')?.textContent?.trim()).toBe('Reply');
  });

  it('marks reply comments as secondary', () => {
    setComponentInputs(fixture, {
      comment: createCommentFixture({ parentCommentId: 'parent-1' }),
    });

    expect((fixture.nativeElement as HTMLElement).querySelector('.comment-container')?.classList)
      .toContain('secondary');
  });

  it('does not render a selection container without a comment', () => {
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.comment-container')).toBeNull();
  });

  it('forwards the comment id once per button event', () => {
    const comment = createCommentFixture({ id: 'comment-42' });
    const listener = vi.fn();
    fixture.componentInstance.onButtonClicked.subscribe(listener);
    setComponentInputs(fixture, { comment, buttonText: 'Reply' });

    (fixture.nativeElement as HTMLElement).querySelector('ion-button')?.click();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('comment-42');
  });
});
