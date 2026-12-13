import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  ModalController: class ModalController {},
}));

import { ModalController } from '@ionic/angular';
import { beforeEach, describe, expect, it } from 'vitest';

import { createModalControllerMock } from 'src/testing/mocks';
import { AddCommentToCalendarModalComponent } from './add-comment-to-calendar-modal.component';

describe('AddCommentToCalendarModalComponent', () => {
  let modal: ReturnType<typeof createModalControllerMock>;
  let component: AddCommentToCalendarModalComponent;

  beforeEach(async () => {
    modal = createModalControllerMock();
    await TestBed.configureTestingModule({
      declarations: [AddCommentToCalendarModalComponent],
      imports: [CommonModule, FormsModule],
      providers: [{ provide: ModalController, useValue: modal }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    component = TestBed.createComponent(AddCommentToCalendarModalComponent).componentInstance;
  });

  it('starts with an empty comment and no selected date', () => {
    expect(component.comment).toBe('');
    expect(component.selectedTime).toBeNull();
    expect(component.initialSelectDate).toBeUndefined();
    expect(component.isValid).toBeFalsy();
  });

  it('keeps the selected date and initializes the child date using timezone-ignored UTC', () => {
    const selection = '2026-03-01T10:15:00.000Z';

    component.onDateChanged(selection);

    const localDate = new Date(selection);
    expect(component.selectedTime).toEqual(localDate);
    expect(component.initialSelectDate).toBe(
      new Date(Date.UTC(
        localDate.getFullYear(),
        localDate.getMonth(),
        localDate.getDate(),
        localDate.getHours(),
        localDate.getMinutes(),
        localDate.getSeconds(),
        localDate.getMilliseconds(),
      )).toISOString(),
    );
  });

  it('rejects empty comments and currently accepts whitespace once a date is selected', () => {
    component.onDateChanged('2026-03-01T10:15:00.000Z');
    expect(component.isValid).toBeFalsy();

    component.comment = '   ';
    expect(component.isValid).toBeTruthy();
  });

  it('cancels the modal once with the cancel role and null data', () => {
    component.cancel();

    expect(modal.dismiss).toHaveBeenCalledOnce();
    expect(modal.dismiss).toHaveBeenCalledWith(null, 'cancel');
  });

  it('confirms once with the original comment and selected Date', () => {
    const selectedTime = new Date('2026-03-01T10:15:00.000Z');
    component.comment = 'Remember this';
    component.selectedTime = selectedTime;

    component.confirm();

    expect(modal.dismiss).toHaveBeenCalledOnce();
    expect(modal.dismiss).toHaveBeenCalledWith(
      { comment: 'Remember this', selectedDate: selectedTime },
      'confirm',
    );
  });
});
