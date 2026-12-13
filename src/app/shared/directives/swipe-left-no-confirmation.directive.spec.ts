import type { DomController, GestureController, GestureDetail } from '@ionic/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({ DomController: class {}, GestureController: class {} }));
vi.mock('../../services/dialogs.service', () => ({ DialogsService: class {} }));

import {
  createDialogsServiceMock,
  createDomControllerMock,
  createElementRefMock,
  createGestureControllerMock,
  setViewportSize,
} from 'src/testing/mocks';
import { SwipeLeftNoConfirmationDirective } from './swipe-left-no-confirmation.directive';

function gestureDetail(deltaX: number): GestureDetail {
  return {
    type: 'pan',
    startX: 0,
    startY: 0,
    startTime: 0,
    currentX: deltaX,
    currentY: 0,
    velocityX: 0,
    velocityY: 0,
    deltaX,
    deltaY: 0,
    currentTime: 0,
    event: new Event('pointermove') as UIEvent,
  };
}

describe('SwipeLeftNoConfirmationDirective', () => {
  let element: HTMLElement;
  let gestures: ReturnType<typeof createGestureControllerMock>;
  let dom: ReturnType<typeof createDomControllerMock>;
  let directive: SwipeLeftNoConfirmationDirective;

  beforeEach(() => {
    setViewportSize(280, 600);
    element = document.createElement('div');
    element.style.transform = 'translateX(3px)';
    element.style.transition = 'linear';
    element.style.zIndex = '4';
    gestures = createGestureControllerMock();
    dom = createDomControllerMock();
    directive = new SwipeLeftNoConfirmationDirective(
      gestures as unknown as GestureController,
      createElementRefMock(element),
      dom as unknown as DomController,
      createDialogsServiceMock() as unknown as DialogsService,
    );
    directive.ngAfterViewInit();
  });

  afterEach(() => directive.ngOnDestroy());

  it('creates and enables a horizontal gesture that leaves scrolling enabled', () => {
    expect(gestures.config).toMatchObject({
      gestureName: 'swipe-left',
      threshold: 15,
      direction: 'x',
    });
    expect(gestures.config?.disableScroll).toBeUndefined();
    expect(gestures.create).toHaveBeenCalledWith(expect.anything(), true);
    expect(gestures.gesture.enable).toHaveBeenCalledOnce();
  });

  it('applies queued movement writes and restores styles below the action threshold', () => {
    dom = createDomControllerMock({ queuedWrites: true });
    directive = new SwipeLeftNoConfirmationDirective(
      gestures as unknown as GestureController,
      createElementRefMock(element),
      dom as unknown as DomController,
      createDialogsServiceMock() as unknown as DialogsService,
    );

    gestures.gesture.onMove(gestureDetail(-80));
    expect(dom.pendingWrites()).toBe(1);
    dom.flushWrites();
    expect(element.style.transform).toBe('translateX(-80px)');
    expect(element.style.zIndex).toBe('2');

    gestures.gesture.onEnd(gestureDetail(-150));
    dom.flushWrites();
    expect(element.style.transform).toBe('translateX(3px)');
    expect(element.style.transition).toBe('linear');
    expect(element.style.zIndex).toBe('4');
  });

  it('flies out and emits exactly once after crossing the threshold', () => {
    const swiped = vi.fn();
    directive.itemSwiped.subscribe(swiped);

    gestures.gesture.onEnd(gestureDetail(-151));
    gestures.gesture.onEnd(gestureDetail(-200));

    expect(element.style.transform).toBe('translate3d(-280px, 0, 0)');
    expect(swiped).toHaveBeenCalledOnce();
  });

  it('allows one completion for each new pointer gesture', () => {
    const swiped = vi.fn();
    directive.itemSwiped.subscribe(swiped);

    gestures.gesture.onEnd(gestureDetail(-151));
    gestures.gesture.onStart(gestureDetail(0));
    gestures.gesture.onEnd(gestureDetail(-151));

    expect(swiped).toHaveBeenCalledTimes(2);
  });

  it('destroys the gesture and ignores movement or completion after teardown', () => {
    const swiped = vi.fn();
    directive.itemSwiped.subscribe(swiped);

    directive.ngOnDestroy();
    gestures.gesture.onMove(gestureDetail(-100));
    gestures.gesture.onEnd(gestureDetail(-200));

    expect(gestures.gesture.destroy).toHaveBeenCalledOnce();
    expect(element.style.transform).toBe('translateX(3px)');
    expect(swiped).not.toHaveBeenCalled();
  });

  it('drops queued DOM writes after teardown', () => {
    const queuedDom = createDomControllerMock({ queuedWrites: true });
    directive = new SwipeLeftNoConfirmationDirective(
      gestures as unknown as GestureController,
      createElementRefMock(element),
      queuedDom as unknown as DomController,
      createDialogsServiceMock() as unknown as DialogsService,
    );

    gestures.gesture.onMove(gestureDetail(-80));
    gestures.gesture.onEnd(gestureDetail(-100));
    directive.ngOnDestroy();
    queuedDom.flushWrites();

    expect(element.style.transform).toBe('translateX(3px)');
    expect(element.style.transition).toBe('0.2s ease-out');
    expect(element.style.zIndex).toBe('4');
  });
});
