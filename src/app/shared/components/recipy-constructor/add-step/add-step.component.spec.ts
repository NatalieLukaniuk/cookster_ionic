/* tslint:disable:no-unused-variable */
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PreparationStep } from '../../../../models/recipies.models';
import { AddStepComponent } from './add-step.component';

describe('AddStepComponent', () => {
  let component: AddStepComponent;
  let fixture: ComponentFixture<AddStepComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddStepComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(AddStepComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('owns Ionic step-entry content and starts cleared', () => {
    expect(component.description).toBe('');
    expect(component.activeTime).toBe('');
    expect(component.passivetime).toBe('');
    expect(component.isAddDisabled).toBe(true);
    expect(fixture.nativeElement.querySelector('ion-textarea')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('ion-input')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('ion-button')).toBeTruthy();
  });

  it('adds exactly one trimmed step and resets the current local fields', () => {
    const emitted = vi.fn<(step: PreparationStep) => void>();
    component.addNewStep.subscribe(emitted);
    component.description = '  Simmer gently  ';
    component.activeTime = '5';
    component.passivetime = ' 10 ';

    component.addStep();
    component.addStep();

    expect(emitted).toHaveBeenCalledOnce();
    expect(emitted).toHaveBeenCalledWith({
      description: 'Simmer gently',
      timeActive: 5,
      timePassive: 10,
    });
    expect(component.description).toBe('');
    expect(component.activeTime).toBe('');
    expect(component.passivetime).toBe('');
    expect(component.isAddDisabled).toBe(true);
  });

  it.each([
    ['', '5', '0'],
    ['   ', '5', '0'],
    ['Mix', '', '0'],
    ['Mix', '   ', '0'],
    ['Mix', '5', ''],
    ['Mix', '5', '\t'],
    ['Mix', 'invalid', '2'],
    ['Mix', '2', '-1'],
  ])('rejects an invalid or incomplete current step %#', (description, active, passive) => {
    const emitted = vi.fn();
    component.addNewStep.subscribe(emitted);
    component.description = description;
    component.activeTime = active;
    component.passivetime = passive;

    expect(component.isAddDisabled).toBe(true);
    component.addStep();

    expect(emitted).not.toHaveBeenCalled();
    expect(component.description).toBe(description);
    expect(component.activeTime).toBe(active);
    expect(component.passivetime).toBe(passive);
  });

  it('does not mutate an emitted step when the editor is cleared or reused', () => {
    const outputs: PreparationStep[] = [];
    component.addNewStep.subscribe(step => outputs.push(step));
    component.description = 'First step';
    component.activeTime = '1';
    component.passivetime = '2';
    component.addStep();
    const firstOutput = outputs[0];

    component.description = 'Second step';
    component.activeTime = '3';
    component.passivetime = '4';
    component.clear();

    expect(firstOutput).toEqual({
      description: 'First step',
      timeActive: 1,
      timePassive: 2,
    });
    expect(outputs).toHaveLength(1);
  });

  it('supports zero-minute values and clears every field explicitly', () => {
    const emitted = vi.fn();
    component.addNewStep.subscribe(emitted);
    component.description = 'Serve';
    component.activeTime = '0';
    component.passivetime = '0';

    expect(component.isAddDisabled).toBe(false);
    component.addStep();

    expect(emitted).toHaveBeenCalledWith({ description: 'Serve', timeActive: 0, timePassive: 0 });
    expect([component.description, component.activeTime, component.passivetime]).toEqual(['', '', '']);
  });
});
