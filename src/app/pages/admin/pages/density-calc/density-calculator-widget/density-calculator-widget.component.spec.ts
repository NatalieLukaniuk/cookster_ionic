import { CUSTOM_ELEMENTS_SCHEMA, Component, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormsModule } from '@angular/forms';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it } from 'vitest';

import { MeasuringUnit, MeasuringUnitText } from 'src/app/models/recipies.models';
import { createDensityCalculatorFixture } from 'src/testing/mocks';
import { DensityCalculatorWidgetComponent } from './density-calculator-widget.component';

class IonicControlStub implements ControlValueAccessor {
  private onChange: (value: unknown) => void = () => undefined;

  writeValue(): void {}
  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(): void {}
  setDisabledState(): void {}

  emitValue(value: unknown): void {
    this.onChange(value);
  }
}

@Component({
  // Intentional Ionic element stub for ngModel integration testing.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'ion-input',
  template: '',
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => IonInputStubComponent),
    multi: true,
  }],
})
class IonInputStubComponent extends IonicControlStub {}

@Component({
  // Intentional Ionic element stub for ngModel integration testing.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'ion-select',
  template: '',
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => IonSelectStubComponent),
    multi: true,
  }],
})
class IonSelectStubComponent extends IonicControlStub {}

describe('DensityCalculatorWidgetComponent', () => {
  let component: DensityCalculatorWidgetComponent;
  let fixture: ComponentFixture<DensityCalculatorWidgetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DensityCalculatorWidgetComponent, IonInputStubComponent, IonSelectStubComponent],
      imports: [FormsModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(DensityCalculatorWidgetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('starts with the existing default product values in both calculator modes', () => {
    const defaults = createDensityCalculatorFixture();

    expect(component.selectedUnit).toBe(defaults.selectedUnit);
    expect(component.quantityInSelectedUnit).toBe(defaults.quantityInSelectedUnit);
    expect(component.quantityInGr).toBe(defaults.quantityInGr);
    expect(component.presetDensity).toBe(defaults.presetDensity);
    expect(component.isCheckMode).toBe(false);
  });

  it('offers fluid unit choices without gram, unspecified, or coffee-spoon units', () => {
    expect(component.MeasuringUnitOptions).toEqual([
      MeasuringUnit.l,
      MeasuringUnit.ml,
      MeasuringUnit.tableSpoon,
      MeasuringUnit.dessertSpoon,
      MeasuringUnit.teaSpoon,
      MeasuringUnit.cup,
      MeasuringUnit.us_cup,
      MeasuringUnit.cl,
    ]);
    expect(component.MeasuringUnitOptions).not.toContain(MeasuringUnit.gr);
    expect(component.MeasuringUnitOptions).not.toContain(MeasuringUnit.none);
    expect(component.MeasuringUnitOptions).not.toContain(MeasuringUnit.coffeeSpoon);
  });

  it('maps each unit to its displayed label', () => {
    component.MeasuringUnitOptions.forEach(unit => {
      expect(component.getMeasuringUnitText(unit)).toBe(MeasuringUnitText[unit]);
    });
  });

  it('calculates density from selected-unit amount and converts preset density to grams', () => {
    Object.assign(component, createDensityCalculatorFixture({
      selectedUnit: MeasuringUnit.tableSpoon,
      quantityInSelectedUnit: 2,
      quantityInGr: 30,
      presetDensity: 1005,
    }));

    expect(component.density).toBe(1005);
    expect(component.calculatedGr).toBe(30);
  });

  it('preserves zero, negative, and missing amount edge-case results', () => {
    component.presetDensity = 1005;

    component.quantityInSelectedUnit = 0;
    component.quantityInGr = 20;
    expect(component.density).toBe(Infinity);
    expect(component.calculatedGr).toBe(0);

    component.quantityInSelectedUnit = -2;
    component.quantityInGr = 20;
    expect(component.density).toBe(-670);
    expect(component.calculatedGr).toBe(-30);

    component.quantityInSelectedUnit = undefined as unknown as number;
    expect(component.density).toBeNaN();
    expect(component.calculatedGr).toBeNaN();
  });

  it('recalculates after every repeated input-state change', () => {
    component.presetDensity = 670;

    const quantityInput = fixture.debugElement
      .query(By.directive(IonInputStubComponent))
      .componentInstance as IonInputStubComponent;

    quantityInput.emitValue(1);
    fixture.detectChanges();
    expect(component.calculatedGr).toBe(10);

    quantityInput.emitValue(2);
    fixture.detectChanges();
    expect(component.calculatedGr).toBe(20);

    component.selectedUnit = MeasuringUnit.l;
    quantityInput.emitValue(0.5);
    component.quantityInGr = 100;
    fixture.detectChanges();
    expect(component.calculatedGr).toBe(335);
    expect(component.density).toBe(200);
  });

  it('renders the check-mode preset density instead of editable gram input', () => {
    fixture.componentRef.setInput('isCheckMode', true);
    fixture.componentRef.setInput('presetDensity', 670);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.calculated-grams')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('ion-input')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.density-field').textContent).toContain('670');
  });
});
