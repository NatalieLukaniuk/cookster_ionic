import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setComponentInputs } from 'src/testing/mocks';
import { RecipyInCalendarSelectPortionsAndAmountComponent } from './recipy-in-calendar-select-portions-and-amount.component';

describe('RecipyInCalendarSelectPortionsAndAmountComponent', () => {
  let fixture: ComponentFixture<RecipyInCalendarSelectPortionsAndAmountComponent>;
  let component: RecipyInCalendarSelectPortionsAndAmountComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [RecipyInCalendarSelectPortionsAndAmountComponent],
      imports: [CommonModule, FormsModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(RecipyInCalendarSelectPortionsAndAmountComponent);
    component = fixture.componentInstance;
  });

  it.each([
    [null, null, 0, 0],
    [0, 0, 0, 0],
    [-2, -25, -2, -25],
    [1.5, 275.25, 1.5, 275.25],
  ])('initializes portions %j and amount %j locally', (portions, amount, expectedPortions, expectedAmount) => {
    setComponentInputs(fixture, { initialPortionsValue: portions, initialAmountValue: amount });

    expect(component.portions).toBe(expectedPortions);
    expect(component.amount).toBe(expectedAmount);
  });

  it('synchronizes later input changes without treating them as user output', () => {
    const portions = vi.fn();
    const amount = vi.fn();
    component.portionsValueChanged.subscribe(portions);
    component.amountValueChanged.subscribe(amount);

    setComponentInputs(fixture, { initialPortionsValue: 3, initialAmountValue: 250 });
    setComponentInputs(fixture, { initialPortionsValue: 5, initialAmountValue: 0 });

    expect(component.portions).toBe(5);
    expect(component.amount).toBe(0);
    expect(portions).not.toHaveBeenCalled();
    expect(amount).not.toHaveBeenCalled();
  });

  it.each([
    ['0', 0],
    ['-2', -2],
    ['1.5', 1.5],
    [0, 0],
    [-3.25, -3.25],
  ])('emits each valid portion boundary exactly once: %j', (input, output) => {
    const listener = vi.fn();
    component.portionsValueChanged.subscribe(listener);

    component.onPortionsValueChanged(input);

    expect(listener).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalledWith(output);
  });

  it.each([
    ['0', 0],
    ['-50', -50],
    ['2.75', 2.75],
  ])('emits each valid amount boundary exactly once: %j', (input, output) => {
    const listener = vi.fn();
    component.amountValueChanged.subscribe(listener);

    component.onAmountValueChanged(input);

    expect(listener).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalledWith(output);
  });

  it.each([null, undefined, '', 'bad', 'Infinity', Number.NaN])('does not calculate or emit missing ingredient amount data %j', input => {
    const portions = vi.fn();
    const amount = vi.fn();
    component.portionsValueChanged.subscribe(portions);
    component.amountValueChanged.subscribe(amount);

    component.onPortionsValueChanged(input);
    component.onAmountValueChanged(input);

    expect(portions).not.toHaveBeenCalled();
    expect(amount).not.toHaveBeenCalled();
  });

  it('changes portion quantities by one and amount by fifty with one output per control click', () => {
    setComponentInputs(fixture, { initialPortionsValue: 2, initialAmountValue: 250 });
    const portions = vi.fn();
    const amount = vi.fn();
    component.portionsValueChanged.subscribe(portions);
    component.amountValueChanged.subscribe(amount);

    const icons = fixture.nativeElement.querySelectorAll('ion-icon') as NodeListOf<HTMLElement>;
    icons[0].click();
    icons[1].click();
    icons[2].click();
    icons[3].click();

    expect(component.portions).toBe(2);
    expect(component.amount).toBe(250);
    expect(portions.mock.calls).toEqual([[3], [2]]);
    expect(amount.mock.calls).toEqual([[300], [250]]);
  });

  it('renders reachable labeled controls for both quantities', () => {
    fixture.detectChanges();
    const labels = fixture.nativeElement.querySelectorAll('ion-label');

    expect(labels).toHaveLength(2);
    expect(fixture.nativeElement.querySelectorAll('ion-input')).toHaveLength(2);
    expect(fixture.nativeElement.querySelectorAll('ion-icon')).toHaveLength(4);
    expect(fixture.nativeElement.textContent).toContain('Кількість порцій');
    expect(fixture.nativeElement.textContent).toContain('Вага порції в грамах');
  });
});
