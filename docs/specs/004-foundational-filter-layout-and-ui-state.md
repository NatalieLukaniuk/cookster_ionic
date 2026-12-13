# Feature Spec: Foundational Filter, Layout, and UI State

## 1. Goal & User Flow
Protect shared in-memory state that drives filtering, responsive layout, loading/error UI, and recipe filtering before components depend on it.

## 2. Architecture & State

### Exact files to cover
- `src/app/services/filter-helper.utils.ts`
- `src/app/filters/services/filters.service.ts`
- `src/app/services/layout.service.ts`
- `src/app/services/ui.service.ts`

### Required mocks in `src/testing/mocks.ts`
- No service providers are required for `FiltersService` or `UiService`; instantiate through `TestBed`.
- Add `setViewportSize(width, height)` and `dispatchResize()` helpers. They must restore the original viewport in cleanup.
- Add typed `makeFilters` and `makeCalendarRecipy` partial fixtures; filter tests need recipes/products with dates and preparation fields.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: these units must work from cached/local state while detached from HTTP; assert no request side effects.
- Ionic navigation: `UiService` route history changes are state-only and must not trigger `Router.navigate`.
- Capacitor: layout uses browser dimensions today; tests cover portrait, landscape, mobile/tablet/desktop thresholds and listener cleanup without a Device plugin.
- Safe area/viewport: explicitly test narrow, wide, short, and high viewports and resize transitions; do not rely on jsdom's default size.

## 4. Testing Plan
- `filter-helper.utils.ts`: title/tag/ingredient/collection/search matches, include/exclude interactions, sorting directions, missing preparation times, null dates, and no-match results; verify original arrays are unchanged.
- `FiltersService`: every toggle, reset, search clear, sorting reset, duplicate toggle, independent include/exclude sets, and signal read-only snapshots.
- `LayoutService`: orientation transitions, breakpoint classifications, initial values, and deterministic unsubscribe/cleanup behavior.
- `UiService`: loading nesting/order, success and error set/reset, sidebar toggling, route/previous-route updates, and repeated calls.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass tests for `src/app/services/filter-helper.utils.ts`.
- [ ] Add and pass tests for `src/app/filters/services/filters.service.ts`.
- [ ] Add and pass viewport transition tests for `src/app/services/layout.service.ts`.
- [ ] Add and pass signal-state tests for `src/app/services/ui.service.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
