# Feature Spec: Gestures and Recipe Search Filter

## 1. Goal & User Flow
Protect touch gestures used on lists/comments and debounced search entry before any gesture or autocomplete modernization.

## 2. Architecture & State

### Exact files to cover
- `src/app/shared/directives/long-press.directive.ts`
- `src/app/shared/directives/swipe-left.directive.ts`
- `src/app/shared/directives/swipe-left-no-confirmation.directive.ts`
- `src/app/filters/components/search-recipies-filter/search-recipies-filter.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createGestureControllerMock` must return a gesture with `enable`, `destroy`, and captured `onStart/onMove/onEnd` callbacks.
- `createDomControllerMock` with queued `write/read` operations, plus `createDialogsServiceMock` configurable for confirmed/cancelled deletion.
- `createElementRefMock`, `createNgZoneMock`, and `createFiltersServiceMock` with a search-toggle spy/signal.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: search updates local filter state; swipe confirmation works offline.
- Ionic navigation: destructive gestures must not navigate; cancel/revert restores item transform/state exactly.
- Capacitor: gestures are Ionic/browser behavior, but no real touch hardware is required. Mock timers, pointer coordinates, and threshold crossings.
- Safe area/viewport: test touch thresholds independent of screen pixels and verify content remains scrollable in narrow viewports.

## 4. Testing Plan
- `LongPressDirective`: timer/threshold, pointer movement cancellation, one event per press, disabled input, Angular zone execution, and destroy cleanup.
- Swipe directives: enable/destroy, move threshold, confirmation/no-confirmation paths, exactly-once action output, cancel/revert transform, and completion errors.
- Search: initial value, debounce/cancellation on rapid typing, clear, destroy, empty/whitespace query, and no updates after teardown.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass fake-timer tests for `src/app/shared/directives/long-press.directive.ts`.
- [x] Add and pass tests for `src/app/shared/directives/swipe-left.directive.ts`.
- [x] Add and pass tests for `src/app/shared/directives/swipe-left-no-confirmation.directive.ts`.
- [x] Add and pass debounced tests for `search-recipies-filter.component.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
