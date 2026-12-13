import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { UiService } from './ui.service';

describe('UiService signal state', () => {
  let service: UiService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    service = TestBed.inject(UiService);
  });

  it('starts with cleared UI state and no route history', () => {
    expect(service.getIsLoading()).toBe(false);
    expect(service.getIsSuccessMessage()).toBeNull();
    expect(service.getIsError()).toBeNull();
    expect(service.getIsSidebarOpen()).toBe(false);
    expect(service.getCurrentRoute()).toBe('');
    expect(service.getPreviousRoute()).toBe('');
  });

  it('preserves the current non-nested loading call order', () => {
    service.setIsLoadingTrue();
    service.setIsLoadingTrue();
    expect(service.getIsLoading()).toBe(true);

    service.setIsLoadingFalse();
    expect(service.getIsLoading()).toBe(false);

    service.setIsLoadingFalse();
    expect(service.getIsLoading()).toBe(false);
  });

  it('sets and dismisses repeated success messages', () => {
    service.showSuccessMessage('Saved');
    expect(service.getIsSuccessMessage()).toBe('Saved');

    service.showSuccessMessage('Saved again');
    expect(service.getIsSuccessMessage()).toBe('Saved again');

    service.dismissSuccessMessage();
    service.dismissSuccessMessage();
    expect(service.getIsSuccessMessage()).toBeNull();
  });

  it('sets and resets repeated errors independently of success messages', () => {
    service.showSuccessMessage('Saved');
    service.setError('Network unavailable');
    expect(service.getIsError()).toBe('Network unavailable');
    expect(service.getIsSuccessMessage()).toBe('Saved');

    service.setError('Network unavailable again');
    expect(service.getIsError()).toBe('Network unavailable again');

    service.resetError();
    service.resetError();
    expect(service.getIsError()).toBeNull();
  });

  it('toggles sidebar state and accepts repeated calls', () => {
    service.setIsSidebarOpen(true);
    service.setIsSidebarOpen(true);
    expect(service.getIsSidebarOpen()).toBe(true);

    service.setIsSidebarOpen(false);
    service.setIsSidebarOpen(false);
    expect(service.getIsSidebarOpen()).toBe(false);
  });

  it('tracks current and previous routes as local state only', () => {
    service.setCurrentRoute('/recipies');
    expect(service.getPreviousRoute()).toBe('');
    expect(service.getCurrentRoute()).toBe('/recipies');

    service.setCurrentRoute('/calendar');
    expect(service.getPreviousRoute()).toBe('/recipies');
    expect(service.getCurrentRoute()).toBe('/calendar');

    service.setCurrentRoute('/calendar');
    expect(service.getPreviousRoute()).toBe('/calendar');
    expect(service.getCurrentRoute()).toBe('/calendar');
  });

  it('exposes read-only signal snapshots rather than writable signals', () => {
    expect('set' in service.getIsLoading).toBe(false);
    expect('update' in service.getIsLoading).toBe(false);
    expect('set' in service.getIsSuccessMessage).toBe(false);
    expect('set' in service.getIsError).toBe(false);
    expect('set' in service.getIsSidebarOpen).toBe(false);
    expect('set' in service.getCurrentRoute).toBe(false);
    expect('set' in service.getPreviousRoute).toBe(false);
  });
});
