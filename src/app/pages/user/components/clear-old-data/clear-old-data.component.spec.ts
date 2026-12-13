import { CommonModule } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Role } from 'src/app/models/auth.models';
import {
  createCalendarDatabaseItemFixture,
  createSettingsDateFixture,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { UserDataService } from 'src/app/services/user-data.service';
import { ClearOldDataComponent } from './clear-old-data.component';

describe('ClearOldDataComponent', () => {
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let component: ClearOldDataComponent;

  beforeEach(() => {
    userData = createUserDataServiceMock();
    TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [ClearOldDataComponent],
      providers: [{ provide: UserDataService, useValue: userData }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    });
    component = TestBed.createComponent(ClearOldDataComponent).componentInstance;
  });

  afterEach(() => vi.useRealTimers());

  it('uses the existing fixed cleanup cutoff and hides for an empty calendar', () => {
    expect(component.oldDate).toEqual(new Date('1/17/2024'));
    expect(component.isOlDataAvailable()).toBe(false);
  });

  it('treats the cutoff day as not older and only exposes strictly earlier calendar dates', () => {
    userData.currentUser.set(createUserFixture({
      plannedRecipies: [
        createCalendarDatabaseItemFixture({ endTime: new Date('2024-01-17T00:00:00') }),
        createCalendarDatabaseItemFixture({ endTime: new Date('2024-01-18T12:00:00') }),
      ],
    }));
    expect(component.isOlDataAvailable()).toBe(false);

    userData.currentUser.set(createUserFixture({
      plannedRecipies: [
        createCalendarDatabaseItemFixture({ endTime: new Date('2024-01-16T23:59:59') }),
      ],
    }));
    expect(component.isOlDataAvailable()).toBe(true);
  });

  it('uses the current moment subtract-month behavior including month-end clamping', () => {
    vi.useFakeTimers();
    vi.setSystemTime(createSettingsDateFixture('2026-03-31T00:00:00'));

    expect(component.getIsOlderThan('28022026', 1)).toBe(false);
    expect(component.getIsOlderThan('27022026', 1)).toBe(true);
    expect(component.getIsOlderThan('01032026', 1)).toBe(false);
  });

  it('uses moment as the current date baseline and accepts a date before today only', () => {
    vi.useFakeTimers();
    vi.setSystemTime(createSettingsDateFixture('2026-01-15T00:00:00'));

    expect(component.getIsOlderThan('14012026', 0)).toBe(true);
    expect(component.getIsOlderThan('15012026', 0)).toBe(false);
    expect(component.getIsOlderThan('16012026', 0)).toBe(false);
  });

  it('delegates one confirmed delete batch to the service and leaves cached data to that service', () => {
    userData.currentUser.set(createUserFixture({
      role: Role.Admin,
      plannedRecipies: [createCalendarDatabaseItemFixture()],
    }));

    component.deleteOldData();

    expect(userData.removePlannedRecipiesOlderThan).toHaveBeenCalledOnce();
    expect(userData.removePlannedRecipiesOlderThan).toHaveBeenCalledWith(component.oldDate);
    expect(userData.userPlannedRecipies()).toHaveLength(1);
  });
});
