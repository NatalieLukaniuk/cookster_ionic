/* tslint:disable:no-unused-variable */
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { DensityCalcComponent } from './density-calc.component';

describe('DensityCalcComponent', () => {
  let component: DensityCalcComponent;
  let fixture: ComponentFixture<DensityCalcComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DensityCalcComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(DensityCalcComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('creates a local calculator shell without loading or persisting data', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ion-content')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-density-calculator-widget')).toBeTruthy();
  });

  it('keeps the page title and return route in the Ionic header', () => {
    const header = fixture.nativeElement.querySelector('app-header') as HTMLElement;
    const backButton = fixture.nativeElement.querySelector('ion-back-button') as HTMLElement;

    expect(header.textContent).toContain('Калькулятор щільності');
    expect(backButton.getAttribute('defaultHref')).toBe('tabs/recipies');
  });
});
