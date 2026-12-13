import { Component, EventEmitter, Output } from '@angular/core';
import { PreparationStep } from '../../../../models/recipies.models';

@Component({
  selector: 'app-add-step',
  templateUrl: './add-step.component.html',
  styleUrls: ['./add-step.component.scss'],
})
export class AddStepComponent {
  @Output() addNewStep = new EventEmitter<PreparationStep>();

  description = '';
  activeTime = '';
  passivetime = '';

  addStep(): void {
    if (this.isAddDisabled) {
      return;
    }

    const step: PreparationStep = {
      description: this.description.trim(),
      timeActive: Number(this.activeTime),
      timePassive: Number(this.passivetime),
    };

    this.addNewStep.emit(step);
    this.clear();
  }

  get isAddDisabled(): boolean {
    return (
      !this.description.trim().length ||
      !this.isValidTime(this.activeTime) ||
      !this.isValidTime(this.passivetime)
    );
  }

  clear(): void {
    this.description = '';
    this.activeTime = '';
    this.passivetime = '';
  }

  private isValidTime(value: string): boolean {
    if (!value.trim().length) {
      return false;
    }

    const minutes = Number(value);
    return Number.isFinite(minutes) && minutes >= 0;
  }
}
