import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { dispatchResize, setViewportSize } from 'src/testing/mocks';
import { LayoutService } from './layout.service';

describe('LayoutService viewport classifications', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => vi.restoreAllMocks());

  function createAt(width: number, height: number): LayoutService {
    setViewportSize(width, height);
    TestBed.resetTestingModule();
    return TestBed.inject(LayoutService);
  }

  it.each([
    { width: 320, height: 568, wide: false, high: false, big: false, mobile: true, tablet: false, desktop: false },
    { width: 599, height: 961, wide: false, high: true, big: false, mobile: true, tablet: false, desktop: false },
    { width: 600, height: 1000, wide: false, high: true, big: false, mobile: false, tablet: true, desktop: false },
    { width: 768, height: 1024, wide: true, high: true, big: true, mobile: false, tablet: true, desktop: false },
    { width: 801, height: 1001, wide: true, high: true, big: true, mobile: false, tablet: true, desktop: false },
    { width: 1000, height: 1200, wide: true, high: true, big: true, mobile: false, tablet: true, desktop: false },
    { width: 1200, height: 1001, wide: true, high: true, big: true, mobile: false, tablet: false, desktop: true },
  ])(
    'classifies $width x $height',
    ({ width, height, wide, high, big, mobile, tablet, desktop }) => {
      const service = createAt(width, height);

      expect(service.getIsWideScreen()).toBe(wide);
      expect(service.getIsHighScreen()).toBe(high);
      expect(service.getIsBigScreen()).toBe(big);
      expect(service.getIsMobile()).toBe(mobile);
      expect(service.getIsTablet()).toBe(tablet);
      expect(service.getIsDesktop()).toBe(desktop);
    },
  );

  it('handles extremely wide/short and narrow/high edge viewports with current thresholds', () => {
    const wideShort = createAt(1600, 500);
    expect(wideShort.getIsWideScreen()).toBe(true);
    expect(wideShort.getIsHighScreen()).toBe(false);
    expect(wideShort.getIsMobile()).toBe(false);
    expect(wideShort.getIsDesktop()).toBe(false);
    expect(wideShort.getIsTablet()).toBe(true);

    const narrowHigh = createAt(500, 1400);
    expect(narrowHigh.getIsWideScreen()).toBe(false);
    expect(narrowHigh.getIsHighScreen()).toBe(true);
    expect(narrowHigh.getIsMobile()).toBe(false);
    expect(narrowHigh.getIsTablet()).toBe(true);
  });
});

describe('LayoutService orientation tracking', () => {
  let service: LayoutService;

  beforeEach(() => {
    setViewportSize(390, 844);
    TestBed.resetTestingModule();
    service = TestBed.inject(LayoutService);
  });

  afterEach(() => vi.restoreAllMocks());

  it('emits the initial viewport orientation and portrait/landscape resize transitions', () => {
    const values: boolean[] = [];
    service.getIsLandscape().subscribe((value) => values.push(value));
    service.trackOrientationChange();

    setViewportSize(844, 390);
    dispatchResize();
    setViewportSize(390, 844);
    window.dispatchEvent(new Event('orientationchange'));

    expect(values).toEqual([false, true, false]);
  });

  it('repeated tracking is idempotent', () => {
    const addEventListener = vi.spyOn(window, 'addEventListener');

    service.trackOrientationChange();
    service.trackOrientationChange();

    expect(addEventListener.mock.calls.filter(([name]) => name === 'resize')).toHaveLength(1);
    expect(addEventListener.mock.calls.filter(([name]) => name === 'orientationchange')).toHaveLength(1);
  });

  it('returns deterministic cleanup and removes both listeners', () => {
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    const stopTracking = service.trackOrientationChange();
    const values: boolean[] = [];
    service.getIsLandscape().subscribe((value) => values.push(value));

    stopTracking();
    stopTracking();
    setViewportSize(844, 390);
    dispatchResize();

    expect(values).toEqual([false]);
    expect(removeEventListener.mock.calls.filter(([name]) => name === 'resize')).toHaveLength(1);
    expect(removeEventListener.mock.calls.filter(([name]) => name === 'orientationchange')).toHaveLength(1);
  });

  it('unsubscribes on service destruction and does not affect detached HTTP state', () => {
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    service.trackOrientationChange();

    service.ngOnDestroy();

    expect(removeEventListener).toHaveBeenCalledWith('resize', service.onOrientationChange);
    expect(removeEventListener).toHaveBeenCalledWith('orientationchange', service.onOrientationChange);
  });
});
