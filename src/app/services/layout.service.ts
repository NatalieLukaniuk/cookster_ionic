import { BehaviorSubject } from 'rxjs';
import { Injectable, OnDestroy } from '@angular/core';

const TABLET_MIN_WIDTH = 600;
const TABLET_MAX_WIDTH = 800;
const TABLET_MIN_HEIGHT = 962;
const TABLET_MAX_HEIGHT = 1000;

@Injectable({
  providedIn: 'root'
})
export class LayoutService implements OnDestroy {

  private isLandscape$ = new BehaviorSubject<boolean>(window.innerWidth > window.innerHeight);
  private isTrackingOrientation = false;

  constructor() { }

  trackOrientationChange() {
    if (!this.isTrackingOrientation) {
      window.addEventListener('resize', this.onOrientationChange);
      window.addEventListener('orientationchange', this.onOrientationChange);
      this.isTrackingOrientation = true;
    }

    return () => this.stopTrackingOrientationChange();
  }

  onOrientationChange = () => {
    this.isLandscape$.next(window.innerWidth > window.innerHeight);
  }

  ngOnDestroy(): void {
    this.stopTrackingOrientationChange();
    this.isLandscape$.complete();
  }

  private stopTrackingOrientationChange() {
    if (!this.isTrackingOrientation) return;

    window.removeEventListener('resize', this.onOrientationChange);
    window.removeEventListener('orientationchange', this.onOrientationChange);
    this.isTrackingOrientation = false;
  }

  getIsLandscape() {
    return this.isLandscape$.asObservable()
  }

  getIsBigScreen() {
    return this.getIsWideScreen() && this.getIsHighScreen()
  }

  getIsWideScreen() {
    return window.innerWidth > 600
  }

  getIsHighScreen() {
    return window.innerHeight > 600
  }

  getIsTablet() {
    const currentWidth = window.innerWidth;
    const currentHeight = window.innerHeight;
    return !this.getIsDesktop() && !this.getIsMobile();     
  }

  getIsDesktop() {
    const currentWidth = window.innerWidth;
    const currentHeight = window.innerHeight;
    return (currentWidth > TABLET_MAX_WIDTH && currentHeight > TABLET_MAX_HEIGHT) && currentWidth > currentHeight
  }

  getIsMobile() {
    const currentWidth = window.innerWidth;
    const currentHeight = window.innerHeight;
    return (currentWidth < TABLET_MIN_WIDTH && currentHeight < TABLET_MIN_HEIGHT) ||
      (currentHeight < TABLET_MIN_WIDTH && currentWidth < TABLET_MIN_HEIGHT)
  }
}
