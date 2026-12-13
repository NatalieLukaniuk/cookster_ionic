import { Component } from '@angular/core';
import { ModalController } from '@ionic/angular';

@Component({
  selector: 'app-controller-list-select-dialog',
  templateUrl: './controller-list-select-dialog.component.html',
  styleUrls: ['./controller-list-select-dialog.component.scss'],
})
export class ControllerListSelectDialogComponent {
  list: string[] = [];
  selected = '';
  presentingElement: Element | undefined | null;

  constructor(private readonly modalCtrl: ModalController) {}

  get isConfirmDisabled(): boolean {
    return !this.list.includes(this.selected);
  }

  cancel(): Promise<boolean> {
    return this.modalCtrl.dismiss(null, 'cancel');
  }

  confirm(): Promise<boolean> {
    if (this.isConfirmDisabled) {
      return Promise.resolve(false);
    }

    return this.modalCtrl.dismiss(this.selected, 'confirm');
  }
}
