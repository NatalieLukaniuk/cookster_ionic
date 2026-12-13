/* tslint:disable:no-unused-variable */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({ GestureController: class {} }));

import type { GestureController, GestureDetail } from '@ionic/angular';

import {
  createElementRefMock,
  createGestureControllerMock,
  createNgZoneMock,
} from 'src/testing/mocks';
import { LongPressDirective } from './long-press.directive';

function gestureDetail(overrides: Partial<GestureDetail> = {}): GestureDetail {
  return {
    type: 'pan',
    startX: 20,
    startY: 30,
    startTime: 0,
    currentX: 20,
    currentY: 30,
    velocityX: 0,
    velocityY: 0,
    deltaX: 0,
    deltaY: 0,
    currentTime: 0,
    event: new Event('pointermove') as UIEvent,
    ...overrides,
  };
}

describe('LongPressDirective', () => {
  let directive: LongPressDirective;
  let gestures: ReturnType<typeof createGestureControllerMock>;
  let zone: ReturnType<typeof createNgZoneMock>;

  beforeEach(() => {
    vi.useFakeTimers();
    gestures = createGestureControllerMock();
    zone = createNgZoneMock();
    directive = new LongPressDirective(
      createElementRefMock(),
      gestures as unknown as GestureController,
      zone,
    );
    directive.ngAfterViewInit();
  });

  afterEach(() => {
    directive.ngOnDestroy();
    vi.useRealTimers();
  });

  it('creates an enabled zero-threshold gesture and runs a press once after the configured delay', () => {
    const press = vi.fn();
    directive.press.subscribe(press);

    gestures.gesture.onStart(gestureDetail());
    vi.advanceTimersByTime(directive.delay - 1);
    expect(press).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(press).toHaveBeenCalledOnce();
    expect(zone.run).toHaveBeenCalledOnce();
    expect(gestures.config).toMatchObject({ threshold: 0, gestureName: 'long-press' });
    expect(gestures.gesture.enable).toHaveBeenCalledWith(true);

    gestures.gesture.onEnd(gestureDetail());
    vi.runOnlyPendingTimers();
    expect(press).toHaveBeenCalledOnce();
  });

  it('emits a tap when the pointer is released before the delay', () => {
    const tap = vi.fn();
    directive.tap.subscribe(tap);

    gestures.gesture.onStart(gestureDetail());
    gestures.gesture.onEnd(gestureDetail());
    vi.advanceTimersByTime(directive.delay);

    expect(tap).toHaveBeenCalledOnce();
  });

  it.each([
    { label: 'x', currentX: 36, currentY: 30 },
    { label: 'y', currentX: 20, currentY: 46 },
  ])('cancels a delayed action after movement beyond 15px on $label', ({ currentX, currentY }) => {
    const press = vi.fn();
    const tap = vi.fn();
    directive.press.subscribe(press);
    directive.tap.subscribe(tap);

    gestures.gesture.onStart(gestureDetail());
    gestures.gesture.onMove(gestureDetail({ currentX, currentY }));
    vi.advanceTimersByTime(directive.delay);

    expect(press).not.toHaveBeenCalled();
    expect(tap).not.toHaveBeenCalled();
  });

  it('allows movement exactly on the 15px threshold', () => {
    const press = vi.fn();
    directive.press.subscribe(press);

    gestures.gesture.onStart(gestureDetail());
    gestures.gesture.onMove(gestureDetail({ currentX: 35 }));
    vi.advanceTimersByTime(directive.delay);

    expect(press).toHaveBeenCalledOnce();
  });

  it('does not schedule callbacks while disabled and can be enabled again', () => {
    const press = vi.fn();
    directive.press.subscribe(press);
    directive.disabled = true;
    directive.ngOnChanges({ disabled: { currentValue: true } } as never);

    gestures.gesture.onStart(gestureDetail());
    vi.runOnlyPendingTimers();

    expect(press).not.toHaveBeenCalled();
    expect(gestures.gesture.enable).toHaveBeenLastCalledWith(false);

    directive.disabled = false;
    directive.ngOnChanges({ disabled: { currentValue: false } } as never);
    expect(gestures.gesture.enable).toHaveBeenLastCalledWith(true);
  });

  it('cancels an active timer when the directive becomes disabled', () => {
    const press = vi.fn();
    const tap = vi.fn();
    directive.press.subscribe(press);
    directive.tap.subscribe(tap);

    gestures.gesture.onStart(gestureDetail());
    vi.advanceTimersByTime(directive.delay - 1);
    directive.disabled = true;
    directive.ngOnChanges({ disabled: { currentValue: true } } as never);
    vi.runOnlyPendingTimers();

    expect(press).not.toHaveBeenCalled();
    expect(tap).not.toHaveBeenCalled();
    expect(directive.action).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('clears pending timers and destroys the Ionic gesture on teardown', () => {
    const press = vi.fn();
    const tap = vi.fn();
    directive.press.subscribe(press);
    directive.tap.subscribe(tap);

    gestures.gesture.onStart(gestureDetail());
    directive.ngOnDestroy();
    vi.runOnlyPendingTimers();

    expect(gestures.gesture.destroy).toHaveBeenCalledOnce();
    expect(press).not.toHaveBeenCalled();
    expect(tap).not.toHaveBeenCalled();
  });
});
