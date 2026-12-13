import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  ActionSheetController: class ActionSheetController {},
  ToastController: class ToastController {},
  ModalController: class ModalController {},
}));

import { ActionSheetController, ModalController, ToastController } from '@ionic/angular';

import { RecipyModalComponent } from 'src/app/shared/components/dialogs/recipy-modal/recipy-modal.component';
import {
  createActionSheetControllerMock,
  createModalControllerMock,
  createOverlayMock,
  createToastControllerMock,
} from 'src/testing/mocks';
import {
  ActionsheetButton,
  CancelButton,
  ConfirmButton,
  DialogsService,
  ModalType,
} from './dialogs.service';

describe('DialogsService characterization', () => {
  function setup() {
    const actionSheetOverlay = createOverlayMock<ActionsheetButton>();
    const toastOverlay = createOverlayMock();
    const modalOverlay = createOverlayMock();
    const actionSheets = createActionSheetControllerMock(actionSheetOverlay);
    const toasts = createToastControllerMock(toastOverlay);
    const modals = createModalControllerMock(modalOverlay);

    TestBed.configureTestingModule({
      providers: [
        DialogsService,
        { provide: ActionSheetController, useValue: actionSheets },
        { provide: ToastController, useValue: toasts },
        { provide: ModalController, useValue: modals },
      ],
    });

    return {
      service: TestBed.inject(DialogsService),
      actionSheetOverlay,
      toastOverlay,
      modalOverlay,
      actionSheets,
      toasts,
      modals,
    };
  }

  beforeEach(() => TestBed.resetTestingModule());

  it('forwards action-sheet options and dismissal role/data exactly', async () => {
    const { service, actionSheets, actionSheetOverlay } = setup();
    const buttons: ActionsheetButton[] = [
      { text: 'Continue', role: 'confirm', data: { action: 'continue' } },
      { text: 'Stop', role: 'cancel', data: { action: 'stop' } },
    ];
    actionSheetOverlay.setDismissResult('cancel', buttons[1]);

    await expect(service.presentActionSheet('Delete?', 'Cannot undo', buttons)).resolves.toEqual({
      role: 'cancel',
      data: buttons[1],
    });
    expect(actionSheets.create).toHaveBeenCalledWith({
      header: 'Delete?',
      subHeader: 'Cannot undo',
      buttons,
    });
    expect(actionSheetOverlay.present).toHaveBeenCalledOnce();
    expect(actionSheetOverlay.onDidDismiss).toHaveBeenCalledOnce();
  });

  it('maps confirmation and cancellation buttons in the current order', async () => {
    const { service, actionSheets, actionSheetOverlay } = setup();
    actionSheetOverlay.setDismissResult('confirm', ConfirmButton);

    await expect(service.openConfirmationDialog('Confirm', 'Proceed?')).resolves.toMatchObject({
      role: 'confirm',
      data: ConfirmButton,
    });
    expect(actionSheets.create).toHaveBeenCalledWith({
      header: 'Confirm',
      subHeader: 'Proceed?',
      buttons: [ConfirmButton, CancelButton],
    });

    actionSheetOverlay.setDismissResult('cancel', CancelButton);
    await expect(service.openConfirmationDialog('Confirm', 'Proceed?')).resolves.toMatchObject({
      role: 'cancel',
      data: CancelButton,
    });
  });

  it('propagates action-sheet presentation failures without waiting for dismissal', async () => {
    const { service, actionSheetOverlay } = setup();
    const error = new Error('action sheet failed');
    actionSheetOverlay.setPresentError(error);

    await expect(service.presentActionSheet('Title', 'Subtitle', [])).rejects.toBe(error);
    expect(actionSheetOverlay.onDidDismiss).not.toHaveBeenCalled();
  });

  it('presents an informational toast with its current message, duration, and position', async () => {
    const { service, toasts, toastOverlay } = setup();

    await expect(service.presentInfoToast('Saved')).resolves.toBeUndefined();
    expect(toasts.create).toHaveBeenCalledWith({
      message: 'Saved',
      duration: 1500,
      position: 'top',
    });
    expect(toastOverlay.present).toHaveBeenCalledOnce();
  });

  it('creates a dismissible toast whose OK handler dismisses that toast', async () => {
    const { service, toasts, toastOverlay } = setup();

    await service.presentInfoToastWithDismiss('Notice');
    const options = toasts.create.mock.calls[0]?.[0] as {
      message: string;
      position: string;
      buttons: Array<{ text: string; role: string; handler?: () => void }>;
    };

    expect(options).toMatchObject({
      message: 'Notice',
      position: 'top',
      buttons: [{ text: 'OK', role: 'info' }],
    });
    options.buttons[0].handler?.();
    expect(toastOverlay.dismiss).toHaveBeenCalledOnce();
  });

  it('propagates failures from both toast presentation paths', async () => {
    const first = setup();
    const firstError = new Error('toast failed');
    first.toastOverlay.setPresentError(firstError);
    await expect(first.service.presentInfoToast('Message')).rejects.toBe(firstError);

    TestBed.resetTestingModule();
    const second = setup();
    const secondError = new Error('dismissible toast failed');
    second.toastOverlay.setPresentError(secondError);
    await expect(second.service.presentInfoToastWithDismiss('Message')).rejects.toBe(secondError);
  });

  it.each([
    [ModalType.ViewRecipy, { recipyId: 'view-1' }],
    [ModalType.EditRecipy, { recipyId: 'edit-1' }],
  ])('opens the recipe modal with exact component props for modal type %s', async (type, data) => {
    const { service, modals, modalOverlay } = setup();

    await expect(service.openModal(type, data)).resolves.toBeUndefined();
    expect(modals.create).toHaveBeenCalledWith({
      component: RecipyModalComponent,
      componentProps: { modalType: type, data },
      cssClass: 'recipy-modal',
    });
    expect(modalOverlay.present).toHaveBeenCalledOnce();
    expect(modalOverlay.onWillDismiss).toHaveBeenCalledOnce();
  });

  it('propagates modal presentation failures without waiting for dismissal', async () => {
    const { service, modalOverlay } = setup();
    const error = new Error('modal failed');
    modalOverlay.setPresentError(error);

    await expect(service.openModal(ModalType.ViewRecipy, { recipyId: 'recipe-1' })).rejects.toBe(error);
    expect(modalOverlay.onWillDismiss).not.toHaveBeenCalled();
  });
});
