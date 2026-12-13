import { DialogsService } from './../../services/dialogs.service';
import {
  AfterViewInit,
  Directive,
  ElementRef,
  EventEmitter,
  OnDestroy,
  Output,
} from '@angular/core';
import { DomController, GestureController } from '@ionic/angular';
import type { Gesture, GestureDetail } from '@ionic/angular';

interface ElementStyles {
  transform: string;
  transition: string;
  zIndex: string;
}

@Directive({
  selector: '[swipeLeftNoConfirmation]',
})
export class SwipeLeftNoConfirmationDirective implements AfterViewInit, OnDestroy {
  @Output() itemSwiped = new EventEmitter<void>();
  windowWidth = 0;

  private readonly gesture: Gesture;
  private readonly initialStyles: ElementStyles;
  private completed = false;
  private destroyed = false;

  constructor(
    private readonly gestureCtrl: GestureController,
    private readonly el: ElementRef<HTMLElement>,
    private readonly domCtrl: DomController,
    private readonly dialog: DialogsService
  ) {
    this.initialStyles = this.getCurrentStyles();
    this.gesture = this.gestureCtrl.create(
      {
        el: this.el.nativeElement,
        gestureName: 'swipe-left',
        threshold: 15,
        direction: 'x',
        onStart: () => {
          if (!this.destroyed) {
            this.completed = false;
          }
        },
        onMove: (event: GestureDetail) => this.onMoveHandler(event),
        onEnd: (event: GestureDetail) => this.onEnd(event),
      },
      true
    );
    this.gesture.enable();
  }

  ngAfterViewInit(): void {
    this.windowWidth = window.innerWidth;
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.completed = true;
    this.gesture.destroy();
  }

  onMoveHandler(event: GestureDetail): void {
    if (this.destroyed || this.completed) {
      return;
    }

    this.domCtrl.write(() => {
      if (this.destroyed) {
        return;
      }
      this.el.nativeElement.style.zIndex = '2';
      this.el.nativeElement.style.transform = `translateX(${event.deltaX}px)`;
    });
  }

  revertChanges(): void {
    this.domCtrl.write(() => {
      if (this.destroyed) {
        return;
      }
      this.restoreStyles();
      this.completed = false;
    });
  }

  private onEnd(event: GestureDetail): void {
    if (this.destroyed || this.completed) {
      return;
    }
    this.completed = true;
    this.el.nativeElement.style.transition = '0.2s ease-out';

    if (event.deltaX >= -150) {
      this.revertChanges();
      return;
    }

    this.domCtrl.write(() => {
      if (!this.destroyed) {
        this.el.nativeElement.style.transform = `translate3d(-${this.windowWidth}px, 0, 0)`;
      }
    });
    this.itemSwiped.emit();
  }

  private getCurrentStyles(): ElementStyles {
    const style = this.el.nativeElement.style;
    return {
      transform: style.transform,
      transition: style.transition,
      zIndex: style.zIndex,
    };
  }

  private restoreStyles(): void {
    const style = this.el.nativeElement.style;
    style.transform = this.initialStyles.transform;
    style.transition = this.initialStyles.transition;
    style.zIndex = this.initialStyles.zIndex;
  }
}
