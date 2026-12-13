import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-recipy-in-calendar-select-portions-and-amount',
  templateUrl: './recipy-in-calendar-select-portions-and-amount.component.html',
  styleUrls: ['./recipy-in-calendar-select-portions-and-amount.component.scss'],
})
export class RecipyInCalendarSelectPortionsAndAmountComponent implements OnInit, OnChanges {
  @Input() initialPortionsValue: number | null = null;
  @Input() initialAmountValue: number | null = null;

  @Output() portionsValueChanged = new EventEmitter<number>();
  @Output() amountValueChanged = new EventEmitter<number>();

  portions = 0;
  amount = 0;

  ngOnInit() {
    this.syncInitialValues();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['initialAmountValue'] || changes['initialPortionsValue']) {
      this.syncInitialValues();
    }
  }

  private syncInitialValues() {
    if (this.initialAmountValue !== null && this.initialAmountValue !== undefined) {
      this.amount = this.initialAmountValue;
    }
    if (this.initialPortionsValue !== null && this.initialPortionsValue !== undefined) {
      this.portions = this.initialPortionsValue;
    }
  }

  onAmountValueChanged(event: string | number | null | undefined) {
    const value = this.toFiniteNumber(event);
    if (value !== null) {
      this.amount = value;
      this.amountValueChanged.emit(value);
    }
  }

  onPortionsValueChanged(event: string | number | null | undefined) {
    const value = this.toFiniteNumber(event);
    if (value !== null) {
      this.portions = value;
      this.portionsValueChanged.emit(value);
    }
  }

  addPortion() {
    this.portions += 1;
    this.onPortionsValueChanged(this.portions);
  }

  removePortion() {
    this.portions -= 1;
    this.onPortionsValueChanged(this.portions);
  }

  addAmount() {
    this.amount += 50;
    this.onAmountValueChanged(this.amount);
  }

  removeAmount() {
    this.amount -= 50;
    this.onAmountValueChanged(this.amount);
  }

  private toFiniteNumber(event: string | number | null | undefined): number | null {
    if (event === null || event === undefined || event === '') return null;
    const value = Number(event);
    return Number.isFinite(value) ? value : null;
  }
}
