import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
} from '@angular/core';

interface InputDialogDismissEvent {
  role?: string;
  data?: unknown;
}

@Component({
  selector: 'app-input-dialog',
  templateUrl: './input-dialog.component.html',
  styleUrls: ['./input-dialog.component.scss'],
})
export class InputDialogComponent implements OnInit {
  @Input() id!: string;
  @Input() buttonText = 'open';
  @Input() inputFieldLabel!: string;
  @Input() inputType = 'string';

  @Output() resultReceived = new EventEmitter<string>();

  result = '';
  presentingElement: Element | undefined | null;
  private dismissalHandled = false;

  ngOnInit(): void {
    this.presentingElement = document.querySelector('.ion-page');
  }

  onPresented(): void {
    this.dismissalHandled = false;
  }

  onDismissed(event?: CustomEvent<InputDialogDismissEvent>): void {
    if (this.dismissalHandled) {
      return;
    }

    this.dismissalHandled = true;
    if (event?.detail?.role === 'cancel') {
      return;
    }

    if (typeof event?.detail?.data === 'string') {
      this.result = event.detail.data;
    }
    this.resultReceived.emit(this.result);
  }

  clearInput(): void {
    this.result = '';
  }
}
