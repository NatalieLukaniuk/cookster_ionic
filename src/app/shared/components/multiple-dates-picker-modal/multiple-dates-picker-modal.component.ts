import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { IonModal } from '@ionic/angular';
import { OverlayEventDetail } from '@ionic/core/components';

interface DateSelectionEventDetail {
  value?: unknown;
}

@Component({
  selector: 'app-multiple-dates-picker-modal',
  templateUrl: './multiple-dates-picker-modal.component.html',
  styleUrls: ['./multiple-dates-picker-modal.component.scss'],
})
export class MultipleDatesPickerModalComponent {
  @Output() datesSelected = new EventEmitter<string[]>();

  @ViewChild(IonModal) modal: IonModal | undefined;

  selectedDates: string[] = [];

  selectedDateChanged(event: CustomEvent<DateSelectionEventDetail>): void {
    this.selectedDates = this.normalizeDates(event?.detail?.value);
  }

  cancel(): void {
    void this.modal?.dismiss(null, 'cancel');
    this.selectedDates = [];
  }

  confirm(): void {
    void this.modal?.dismiss([...this.selectedDates], 'confirm');
  }

  onWillDismiss(event: CustomEvent<OverlayEventDetail<string[]>>): void {
    if (event.detail.role === 'confirm' && Array.isArray(event.detail.data)) {
      this.datesSelected.emit(this.normalizeDates(event.detail.data));
    }
    this.selectedDates = [];
  }

  private normalizeDates(value: unknown): string[] {
    const values = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
    return [...new Set(values.filter((date): date is string => this.isValidDateValue(date)))];
  }

  private isValidDateValue(value: unknown): value is string {
    return typeof value === 'string'
      && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value)
      && !Number.isNaN(Date.parse(value));
  }
}
