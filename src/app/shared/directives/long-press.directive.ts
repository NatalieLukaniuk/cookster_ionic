import {
  AfterViewInit,
  Directive,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
} from '@angular/core';
import { GestureController } from '@ionic/angular';
import type { Gesture, GestureDetail } from '@ionic/angular';

@Directive({
  selector: '[appLongPress]',
})
export class LongPressDirective implements AfterViewInit, OnChanges, OnDestroy {
  @Output() tap = new EventEmitter<void>();
  @Output() press = new EventEmitter<void>();
  @Input() delay = 300;
  @Input() disabled = false;

  action: ReturnType<typeof setTimeout> | undefined;

  private positions = {
    start: { x: 0, y: 0 },
    current: { x: 0, y: 0 },
  };
  private longPressActive = false;
  private gesture: Gesture | undefined;
  private destroyed = false;

  constructor(
    private readonly el: ElementRef<HTMLElement>,
    private readonly gestureCtrl: GestureController,
    private readonly zone: NgZone,
  ) {}

  ngAfterViewInit(): void {
    this.loadLongPressOnElement();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['disabled'] !== undefined && this.gesture) {
      if (this.disabled) {
        this.longPressActive = false;
        this.clearAction();
      }
      this.gesture.enable(!this.disabled);
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.longPressActive = false;
    this.clearAction();
    this.gesture?.destroy();
  }

  loadLongPressOnElement(): void {
    this.gesture = this.gestureCtrl.create({
      el: this.el.nativeElement,
      threshold: 0,
      gestureName: 'long-press',
      onStart: (event: GestureDetail) => this.onStart(event),
      onMove: (event: GestureDetail) => this.onMove(event),
      onEnd: () => this.onEnd(),
    });
    this.gesture.enable(!this.disabled);
  }

  private onStart(event: GestureDetail): void {
    if (this.disabled || this.destroyed) {
      return;
    }

    this.longPressActive = true;
    this.positions = {
      start: { x: event.startX, y: event.startY },
      current: { x: event.currentX, y: event.currentY },
    };
    this.longPressAction();
  }

  private onMove(event: GestureDetail): void {
    if (this.disabled || this.destroyed) {
      return;
    }
    this.positions.current = { x: event.currentX, y: event.currentY };
  }

  private onEnd(): void {
    this.longPressActive = false;
  }

  private longPressAction(): void {
    this.clearAction();
    this.action = setTimeout(() => {
      this.action = undefined;
      if (this.disabled || this.destroyed) {
        return;
      }

      this.zone.run(() => {
        const xDistance = Math.abs(this.positions.start.x - this.positions.current.x);
        const yDistance = Math.abs(this.positions.start.y - this.positions.current.y);
        if (xDistance > 15 || yDistance > 15) {
          return;
        }

        if (this.longPressActive) {
          this.longPressActive = false;
          this.press.emit();
        } else {
          this.tap.emit();
        }
      });
    }, this.delay);
  }

  private clearAction(): void {
    if (this.action !== undefined) {
      clearTimeout(this.action);
      this.action = undefined;
    }
  }
}
