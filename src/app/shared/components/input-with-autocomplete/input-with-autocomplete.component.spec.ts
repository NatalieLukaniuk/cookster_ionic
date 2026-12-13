import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SimpleChange } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSuggestionFixture, setViewport } from 'src/testing/mocks';

import { InputWithAutocompleteComponent } from './input-with-autocomplete.component';

describe('InputWithAutocompleteComponent', () => {
  let component: InputWithAutocompleteComponent;
  let fixture: ComponentFixture<InputWithAutocompleteComponent>;
  let autocomplete: { clear: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [InputWithAutocompleteComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(InputWithAutocompleteComponent);
    component = fixture.componentInstance;
    autocomplete = { clear: vi.fn(), close: vi.fn() };
    component.autocomplete = autocomplete;
    fixture.detectChanges();
    component.autocomplete = autocomplete;
  });

  it('should create with the existing empty/no-result template owned by the component', () => {
    expect(component).toBeTruthy();
    expect(component.suggestions).toEqual([]);
    expect(fixture.nativeElement.querySelector('ng-autocomplete')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ng-template')).toBeNull();
  });

  it('emits exact local suggestions, including duplicate labels and one output per event', () => {
    const first = createSuggestionFixture('Milk');
    const second = createSuggestionFixture('Milk');
    const emitted = vi.fn<(value: string) => void>();
    component.suggestions = [first, second];
    component.itemSelected.subscribe(emitted);

    component.selectEvent(component.suggestions[0]);
    component.selectEvent(component.suggestions[1]);

    expect(emitted).toHaveBeenCalledTimes(2);
    expect(emitted.mock.calls.map(call => call[0])).toEqual(['Milk', 'Milk']);
    expect(autocomplete.close).toHaveBeenCalledTimes(2);
  });

  it('selects the exact no-result text while remaining entirely local and offline', () => {
    const emitted = vi.fn<(value: string) => void>();
    component.itemSelected.subscribe(emitted);
    component.inputItem = '  A long custom shopping item  ';

    component.selectEvent(component.inputItem);

    expect(emitted).toHaveBeenCalledWith('  A long custom shopping item  ');
    expect(component.isSelected).toBe(true);
  });

  it('clears selected and typed state for clear events and public clearing', () => {
    component.initialValue = 'Milk';
    component.inputItem = 'Mi';
    component.isSelected = true;

    component.onClearSearch();

    expect([component.initialValue, component.inputItem, component.isSelected]).toEqual(['', '', false]);

    component.initialValue = 'Bread';
    component.inputItem = 'Br';
    component.clearSearch();

    expect([component.initialValue, component.inputItem, component.isSelected]).toEqual(['', '', false]);
    expect(autocomplete.clear).toHaveBeenCalledOnce();
    expect(autocomplete.close).toHaveBeenCalledOnce();
  });

  it('removes a stale selected value when suggestions change but preserves a valid one', () => {
    component.suggestions = ['Milk'];
    component.initialValue = 'Milk';
    component.isSelected = true;

    component.ngOnChanges({ suggestions: new SimpleChange(['Old'], ['Milk'], false) });
    expect(component.initialValue).toBe('Milk');

    component.suggestions = ['Bread'];
    component.ngOnChanges({ suggestions: new SimpleChange(['Milk'], ['Bread'], false) });

    expect(component.initialValue).toBe('');
    expect(component.isSelected).toBe(false);
  });

  it('keeps selection callbacks intact for long names in a narrow short viewport', () => {
    setViewport(320, 420);
    const longName = 'A'.repeat(240);
    const emitted = vi.fn<(value: string) => void>();
    component.itemSelected.subscribe(emitted);

    component.selectEvent(longName);

    expect(emitted).toHaveBeenCalledOnce();
    expect(emitted).toHaveBeenCalledWith(longName);
  });
});
