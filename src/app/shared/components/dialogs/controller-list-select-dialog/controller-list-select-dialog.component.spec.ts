import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  ModalController: class ModalController {},
}));

import { ModalController } from '@ionic/angular';
import { createModalControllerMock } from 'src/testing/mocks';
import { ControllerListSelectDialogComponent } from './controller-list-select-dialog.component';

describe('ControllerListSelectDialogComponent', () => {
  let fixture: ComponentFixture<ControllerListSelectDialogComponent>;
  let component: ControllerListSelectDialogComponent;
  let modalController: ReturnType<typeof createModalControllerMock<string>>;

  beforeEach(async () => {
    modalController = createModalControllerMock<string>();
    await TestBed.configureTestingModule({
      declarations: [ControllerListSelectDialogComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [{ provide: ModalController, useValue: modalController }],
    }).compileComponents();

    fixture = TestBed.createComponent(ControllerListSelectDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('starts with no selection and owns Ionic content locally', () => {
    expect(component.list).toEqual([]);
    expect(component.selected).toBe('');
    expect(component.isConfirmDisabled).toBe(true);
    expect(fixture.nativeElement.querySelector('ion-header')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ion-content')).toBeTruthy();
  });

  it('does not confirm when the list is empty or selection is stale', async () => {
    await expect(component.confirm()).resolves.toBe(false);

    component.list = ['Daily'];
    component.selected = 'Missing';
    await expect(component.confirm()).resolves.toBe(false);

    expect(modalController.dismiss).not.toHaveBeenCalled();
  });

  it('returns the exact selected item and confirm role', async () => {
    component.list = ['Daily', 'Weekly', '  custom  '];
    component.selected = '  custom  ';

    await expect(component.confirm()).resolves.toBe(true);

    expect(modalController.dismiss).toHaveBeenCalledOnce();
    expect(modalController.dismiss).toHaveBeenCalledWith('  custom  ', 'confirm');
  });

  it('allows duplicate list entries without mutating the list or selected value', async () => {
    const list = ['Daily', 'Daily'];
    component.list = list;
    component.selected = 'Daily';

    await component.confirm();

    expect(component.list).toBe(list);
    expect(component.list).toEqual(['Daily', 'Daily']);
    expect(component.selected).toBe('Daily');
  });

  it('cancels without mutating list or selection and does not send data', async () => {
    component.list = ['Daily', 'Weekly'];
    component.selected = 'Weekly';
    const original = [...component.list];

    await expect(component.cancel()).resolves.toBe(true);

    expect(modalController.dismiss).toHaveBeenCalledWith(null, 'cancel');
    expect(component.list).toEqual(original);
    expect(component.selected).toBe('Weekly');
  });
});
