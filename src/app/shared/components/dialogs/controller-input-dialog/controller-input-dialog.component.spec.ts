import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  ModalController: class ModalController {},
}));

import { ModalController } from '@ionic/angular';
import { createModalControllerMock } from 'src/testing/mocks';
import { ControllerInputDialogComponent } from './controller-input-dialog.component';

describe('ControllerInputDialogComponent', () => {
  let fixture: ComponentFixture<ControllerInputDialogComponent>;
  let component: ControllerInputDialogComponent;
  let modalController: ReturnType<typeof createModalControllerMock<string>>;

  beforeEach(async () => {
    modalController = createModalControllerMock<string>();
    await TestBed.configureTestingModule({
      declarations: [ControllerInputDialogComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [{ provide: ModalController, useValue: modalController }],
    }).compileComponents();

    fixture = TestBed.createComponent(ControllerInputDialogComponent);
    component = fixture.componentInstance;
  });

  it('initializes local props and copies fillValue without network or keyboard dependencies', () => {
    component.inputFieldLabel = 'Amount';
    component.inputType = 'tel';
    component.fillValue = '12.5';
    fixture.detectChanges();

    expect(component.inputFieldLabel).toBe('Amount');
    expect(component.inputType).toBe('tel');
    expect(component.result).toBe('12.5');
    expect(fixture.nativeElement.querySelector('ion-header')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ion-content')).toBeTruthy();
  });

  it('cancels the current overlay with the cancel role and null data', async () => {
    fixture.detectChanges();
    component.result = 'unchanged draft';

    await expect(component.cancel()).resolves.toBe(true);

    expect(modalController.dismiss).toHaveBeenCalledOnce();
    expect(modalController.dismiss).toHaveBeenCalledWith(null, 'cancel');
    expect(component.result).toBe('unchanged draft');
  });

  it('confirms exact valid values, including long text and surrounding spaces', async () => {
    fixture.detectChanges();
    component.result = `  ${'value '.repeat(80)}  `;

    await expect(component.confirm()).resolves.toBe(true);

    expect(modalController.dismiss).toHaveBeenCalledWith(component.result, 'confirm');
  });

  it.each(['', ' ', '\t\n'])('rejects empty or whitespace-only confirmation %j', async value => {
    fixture.detectChanges();
    component.result = value;

    expect(component.isConfirmDisabled).toBe(true);
    await expect(component.confirm()).resolves.toBe(false);
    expect(modalController.dismiss).not.toHaveBeenCalled();
  });

  it('returns the configurable dismissal result', async () => {
    modalController = createModalControllerMock<string>(undefined, { dismissal: false });
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      declarations: [ControllerInputDialogComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [{ provide: ModalController, useValue: modalController }],
    }).compileComponents();
    component = TestBed.createComponent(ControllerInputDialogComponent).componentInstance;
    component.result = 'valid';

    await expect(component.confirm()).resolves.toBe(false);
  });
});
