import { Component, OnInit } from '@angular/core';
import { ModalController } from '@ionic/angular';

@Component({
  selector: 'app-controller-input-dialog',
  templateUrl: './controller-input-dialog.component.html',
  styleUrls: ['./controller-input-dialog.component.scss'],
})
export class ControllerInputDialogComponent implements OnInit {
  inputFieldLabel!: string;
  inputType = 'string';
  fillValue = '';
  result = '';
  presentingElement: Element | undefined | null;

  constructor(private readonly modalCtrl: ModalController) {}

  ngOnInit(): void {
    this.result = this.fillValue;
  }

  get isConfirmDisabled(): boolean {
    return !String(this.result ?? '').trim().length;
  }

  cancel(): Promise<boolean> {
    return this.modalCtrl.dismiss(null, 'cancel');
  }

  confirm(): Promise<boolean> {
    if (this.isConfirmDisabled) {
      return Promise.resolve(false);
    }

    return this.modalCtrl.dismiss(this.result, 'confirm');
  }
}
