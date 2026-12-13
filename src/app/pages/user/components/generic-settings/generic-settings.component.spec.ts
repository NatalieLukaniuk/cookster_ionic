import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, forwardRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Preferences } from 'src/app/models/auth.models';
import {
  createFamilyMemberFixture,
  createPreferencesFixture,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { UserDataService } from 'src/app/services/user-data.service';
import { GenericSettingsComponent } from './generic-settings.component';

@Component({
  selector: 'ion-input',
  template: '',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SettingsIonInputStub), multi: true }],
})
class SettingsIonInputStub implements ControlValueAccessor {
  writeValue(_value: unknown): void {}
  registerOnChange(_change: (value: unknown) => void): void {}
  registerOnTouched(_touch: () => void): void {}
  setDisabledState(_isDisabled: boolean): void {}
}

describe('GenericSettingsComponent', () => {
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let component: GenericSettingsComponent;

  beforeEach(async () => {
    vi.useFakeTimers();
    userData = createUserDataServiceMock();
    userData.currentUser.set(createUserFixture({
      preferences: createPreferencesFixture({ defaultPortionSize: 300 }),
      family: [createFamilyMemberFixture()],
    }));
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [GenericSettingsComponent, SettingsIonInputStub],
      providers: [{ provide: UserDataService, useValue: userData }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    const fixture = TestBed.createComponent(GenericSettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('loads cached preferences and computes the existing portion-setting availability', () => {
    expect(component.preferences().defaultPortionSize).toBe(300);
    expect(component.defaultPortionSize).toBe('300');
    expect(component.$isEditDefaultPortionEnabled()).toBe(true);
    expect(component.$isUseIndividualPortionsEnabled()).toBe(true);

    userData.currentUser.set(createUserFixture({
      preferences: createPreferencesFixture({ isUseRecommendedPortionSize: true }),
      family: [createFamilyMemberFixture({ portionSizePercentage: null })],
    }));
    expect(component.$isEditDefaultPortionEnabled()).toBe(false);
    expect(component.$isUseIndividualPortionsEnabled()).toBe(false);
  });

  it.each([
    ['isUseRecommendedPortionSize', true],
    ['isUsePersonalizedPortionSize', true],
  ] as const)('updates the %s preference toggle', (key, checked) => {
    const previous: Preferences = createPreferencesFixture();
    component.preferences.set(previous);
    component.onToggled(key, { detail: { checked } });

    expect(component.preferences()[key]).toBe(checked);
    expect(userData.updatePreferences).toHaveBeenCalledOnce();
    expect(userData.updatePreferences).toHaveBeenCalledWith(component.preferences());
  });

  it('keeps recommended and personalized portions mutually exclusive', () => {
    component.preferences.set(createPreferencesFixture({ isUseRecommendedPortionSize: true }));
    component.onToggled('isUsePersonalizedPortionSize', { detail: { checked: true } });
    expect(component.preferences().isUsePersonalizedPortionSize).toBe(false);

    component.preferences.set(createPreferencesFixture({ isUsePersonalizedPortionSize: true }));
    component.onToggled('isUseRecommendedPortionSize', { detail: { checked: true } });
    expect(component.preferences().isUseRecommendedPortionSize).toBe(false);
    expect(userData.updatePreferences).toHaveBeenCalledTimes(2);
  });

  it('debounces default portion updates and persists the latest numeric value', async () => {
    component.changeDefaultPortionSize('320');
    await vi.advanceTimersByTimeAsync(699);
    expect(userData.updatePreferences).not.toHaveBeenCalled();

    component.changeDefaultPortionSize('350');
    await vi.advanceTimersByTimeAsync(700);
    expect(component.preferences().defaultPortionSize).toBe(350);
    expect(userData.updatePreferences).toHaveBeenCalledOnce();
  });

  it('preserves current behavior for invalid and unchanged values', async () => {
    component.changeDefaultPortionSize('not-a-number');
    await vi.advanceTimersByTimeAsync(700);
    expect(Number.isNaN(component.preferences().defaultPortionSize)).toBe(true);
    expect(userData.updatePreferences).toHaveBeenCalledOnce();

    userData.updatePreferences.mockClear();
    component.onToggled('isUseRecommendedPortionSize', {
      detail: { checked: component.preferences().isUseRecommendedPortionSize },
    });
    expect(userData.updatePreferences).toHaveBeenCalledOnce();
  });

  it('cancels a pending default portion write on destroy and does not mutate cached source preferences', async () => {
    const cachedPreferences = userData.userPreferences();
    component.changeDefaultPortionSize('400');
    component.ngOnDestroy();
    await vi.advanceTimersByTimeAsync(700);

    expect(userData.updatePreferences).not.toHaveBeenCalled();
    expect(userData.userPreferences()).toBe(cachedPreferences);
  });
});
