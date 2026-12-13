/* tslint:disable:no-unused-variable */

import type { DomController, GestureController, GestureDetail } from '@ionic/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({ DomController: class {}, GestureController: class {} }));
vi.mock('../../services/dialogs.service', () => ({ DialogsService: class {} }));

import { DialogsService } from '../../services/dialogs.service';
import {
  createDialogsServiceMock,
  createDomControllerMock,
  createElementRefMock,
  createGestureControllerMock,
  setViewportSize,
} from 'src/testing/mocks';
import { SwipeLeftDirective } from './swipe-left.directive';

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

describe('SwipeLeftDirective', () => {
  let element: HTMLElement;
  let gestures: ReturnType<typeof createGestureControllerMock>;
  let dom: ReturnType<typeof createDomControllerMock>;
  let dialogs: ReturnType<typeof createDialogsServiceMock>;
  let directive: SwipeLeftDirective;

  beforeEach(() => {
    setViewportSize(320, 640);
    element = document.createElement('div');
    element.innerText = 'Ingredient';
    element.style.transform = 'translateX(4px)';
    element.style.transition = 'none';
    element.style.zIndex = '1';
    gestures = createGestureControllerMock();
    dom = createDomControllerMock();
    dialogs = createDialogsServiceMock();
    directive = new SwipeLeftDirective(
      gestures as unknown as GestureController,
      createElementRefMock(element),
      dom as unknown as DomController,
      dialogs as unknown as DialogsService,
    );
    directive.ngAfterViewInit();
  });

  afterEach(() => directive.ngOnDestroy());

  it('enables the horizontal Ionic gesture and destroys it on teardown', () => {
    expect(gestures.config).toMatchObject({
      gestureName: 'swipe-left',
      threshold: 15,
      direction: 'x',
    });
    expect(gestures.config?.disableScroll).toBeUndefined();
    expect(gestures.create).toHaveBeenCalledWith(expect.anything(), true);
    expect(gestures.gesture.enable).toHaveBeenCalledOnce();

    directive.ngOnDestroy();
    expect(gestures.gesture.destroy).toHaveBeenCalledOnce();
  });

  it('queues movement writes without disabling page scrolling', () => {
    dom = createDomControllerMock({ queuedWrites: true });
    directive = new SwipeLeftDirective(
      gestures as unknown as GestureController,
      createElementRefMock(element),
      dom as unknown as DomController,
      dialogs as unknown as DialogsService,
    );

    gestures.gesture.onMove(gestureDetail(-40));
    expect(dom.pendingWrites()).toBe(1);
    expect(element.style.transform).toBe('translateX(4px)');

    dom.flushWrites();
    expect(element.style.zIndex).toBe('2');
    expect(element.style.transform).toBe('translateX(-40px)');
  });

  it('reverts a swipe ending exactly at the -150px action threshold', () => {
    gestures.gesture.onMove(gestureDetail(-120));
    gestures.gesture.onEnd(gestureDetail(-150));

    expect(dialogs.openConfirmationDialog).not.toHaveBeenCalled();
    expect(element.style.transform).toBe('translateX(4px)');
    expect(element.style.transition).toBe('none');
    expect(element.style.zIndex).toBe('1');
  });

  it('flies out by the narrow viewport width and emits once after confirmation', async () => {
    const deleted = vi.fn();
    directive.deleteItem.subscribe(deleted);

    gestures.gesture.onEnd(gestureDetail(-151));
    gestures.gesture.onEnd(gestureDetail(-180));
    await vi.waitFor(() => expect(dialogs.openConfirmationDialog).toHaveBeenCalledOnce());

    expect(element.style.transform).toBe('translate3d(-320px, 0, 0)');
    expect(dialogs.openConfirmationDialog).toHaveBeenCalledWith(
      'Видалити Ingredient?',
      'Ця дія незворотня',
    );
    expect(deleted).toHaveBeenCalledOnce();
  });

  it('restores every original style after confirmation is cancelled', async () => {
    dialogs.setConfirmationResult(false);

    gestures.gesture.onEnd(gestureDetail(-151));
    await vi.waitFor(() => expect(element.style.transform).toBe('translateX(4px)'));

    expect(element.style.transition).toBe('none');
    expect(element.style.zIndex).toBe('1');
  });

  it('restores styles and does not emit when confirmation fails', async () => {
    const deleted = vi.fn();
    directive.deleteItem.subscribe(deleted);
    dialogs.setConfirmationError(new Error('dialog failed'));

    gestures.gesture.onEnd(gestureDetail(-151));
    await vi.waitFor(() => expect(element.style.transform).toBe('translateX(4px)'));

    expect(deleted).not.toHaveBeenCalled();
    expect(element.style.transition).toBe('none');
  });

  it('ignores gesture work and a late confirmation result after teardown', async () => {
    let resolveConfirmation: ((result: { role: string; data: undefined }) => void) | undefined;
    dialogs.openConfirmationDialog.mockImplementation(
      () => new Promise(resolve => { resolveConfirmation = resolve; }),
    );
    const deleted = vi.fn();
    directive.deleteItem.subscribe(deleted);

    gestures.gesture.onEnd(gestureDetail(-151));
    directive.ngOnDestroy();
    gestures.gesture.onMove(gestureDetail(-200));
    resolveConfirmation?.({ role: 'confirm', data: undefined });
    await Promise.resolve();

    expect(deleted).not.toHaveBeenCalled();
    expect(gestures.gesture.destroy).toHaveBeenCalledOnce();
  });

  it('drops queued DOM writes after teardown', () => {
    const queuedDom = createDomControllerMock({ queuedWrites: true });
    directive = new SwipeLeftDirective(
      gestures as unknown as GestureController,
      createElementRefMock(element),
      queuedDom as unknown as DomController,
      dialogs as unknown as DialogsService,
    );

    gestures.gesture.onMove(gestureDetail(-80));
    gestures.gesture.onEnd(gestureDetail(-100));
    directive.ngOnDestroy();
    queuedDom.flushWrites();

    expect(element.style.transform).toBe('translateX(4px)');
    expect(element.style.transition).toBe('0.2s ease-out');
    expect(element.style.zIndex).toBe('1');
  });
});
