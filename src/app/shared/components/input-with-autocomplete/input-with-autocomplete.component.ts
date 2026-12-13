import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';

interface AutocompleteControl {
  clear(): void;
  close(): void;
}

@Component({
  selector: 'app-input-with-autocomplete',
  templateUrl: './input-with-autocomplete.component.html',
  styleUrls: ['./input-with-autocomplete.component.scss']
})
export class InputWithAutocompleteComponent implements OnChanges {
  @Input() suggestions: string[] = [];
  @Input() placeholder: string = '';

  @Output() itemSelected = new EventEmitter<string>();
  isSelected = false;

  inputItem: string = '';
  initialValue: string = '';

  @ViewChild('autocomplete') autocomplete?: AutocompleteControl;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['suggestions'] || !this.initialValue) {
      return;
    }

    if (!this.suggestions.includes(this.initialValue)) {
      this.isSelected = false;
      this.initialValue = '';
    }
  }

  setSelected(value: string): void {
    this.initialValue = value;
  }

  selectEvent(item: string): void {
    this.isSelected = true;
    this.itemSelected.emit(item);
    this.autocomplete?.close();
  }

  onClearSearch(): void {
    this.isSelected = false;
    this.initialValue = '';
    this.inputItem = '';
  }

  clearSearch(): void {
    this.onClearSearch();
    this.autocomplete?.clear();
    this.autocomplete?.close();
  }
}
