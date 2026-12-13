import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InputDialogComponent } from './input-dialog.component';

describe('InputDialogComponent', () => {
  let component: InputDialogComponent;
  let fixture: ComponentFixture<InputDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [InputDialogComponent],
      imports: [FormsModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(InputDialogComponent);
    fixture.componentRef.setInput('id', 'collection');
    fixture.componentRef.setInput('buttonText', 'Add collection');
    fixture.componentRef.setInput('inputFieldLabel', 'Collection name');
    fixture.detectChanges();
    component = fixture.componentInstance;
  });

  it('keeps initial local input props and Ionic-owned modal content without network work', () => {
    expect(component.id).toBe('collection');
    expect(component.buttonText).toBe('Add collection');
    expect(component.inputFieldLabel).toBe('Collection name');
    expect(component.inputType).toBe('string');
    expect(component.result).toBe('');
    expect(fixture.nativeElement.querySelector('ion-modal')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ion-content')).toBeFalsy();
  });

  it('emits the exact confirmed value, including long and whitespace-containing text', () => {
    const received = vi.fn();
    component.resultReceived.subscribe(received);
    const value = `  ${'Long collection '.repeat(40)} `;

    component.onPresented();
    component.onDismissed(new CustomEvent('didDismiss', {
      detail: { role: 'confirm', data: value },
    }));

    expect(received).toHaveBeenCalledOnce();
    expect(received).toHaveBeenCalledWith(value);
    expect(component.result).toBe(value);
  });

  it('does not emit a value for cancellation', () => {
    const received = vi.fn();
    component.resultReceived.subscribe(received);
    component.result = 'draft';

    component.onPresented();
    component.onDismissed(new CustomEvent('didDismiss', {
      detail: { role: 'cancel', data: null },
    }));

    expect(received).not.toHaveBeenCalled();
    expect(component.result).toBe('draft');
  });

  it('protects against duplicate dismissal events until the next presentation', () => {
    const received = vi.fn();
    component.resultReceived.subscribe(received);
    component.result = 'first';
    component.onPresented();

    component.onDismissed();
    component.onDismissed();

    expect(received).toHaveBeenCalledOnce();

    component.onPresented();
    component.result = 'second';
    component.onDismissed();
    expect(received.mock.calls).toEqual([['first'], ['second']]);
  });

  it('clears empty or whitespace-containing input locally', () => {
    component.result = '   ';
    component.clearInput();

    expect(component.result).toBe('');
  });
});
