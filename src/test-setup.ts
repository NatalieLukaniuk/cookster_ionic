import '@analogjs/vitest-angular/setup-zone';

import { getTestBed } from '@angular/core/testing';

import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';

getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);

Object.defineProperty(window, 'innerWidth', {
  configurable: true,
  value: 1280,
});
Object.defineProperty(window, 'innerHeight', {
  configurable: true,
  value: 800,
});

Object.defineProperty(window, 'matchMedia', {
  configurable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

if (!screen.orientation) {
  Object.defineProperty(screen, 'orientation', {
    configurable: true,
    value: {
      type: 'landscape-primary',
      angle: 90,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
      onchange: null,
      lock: async () => undefined,
      unlock: () => undefined,
    } satisfies ScreenOrientation,
  });
}
