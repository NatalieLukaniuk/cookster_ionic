# Feature Spec: Vitest Harness and Shared Test Mocks

## 1. Goal & User Flow
Establish the reusable Vitest/Angular harness required by ADR-001 Stage 1 before adding characterization tests. No user navigation changes are intended. The harness must support Ionic page, modal, tab, gesture, Firebase, HTTP, and Capacitor tests without network or native-device access.

## 2. Architecture & State

### Exact files in scope
- `vite.config.ts`
- `tsconfig.spec.json`
- `src/test-setup.ts`
- `src/testing/mocks.ts` (create; all reusable mocks live here)
- `src/app/app.component.spec.ts` (harness smoke test only)

The harness must remain compatible with Angular 18.2, Ionic 8.4, Vitest 3, and `@analogjs/vitest-angular`. Tests must use strict types and never mutate real Firebase or browser state.

### Required reusable mocks in `src/testing/mocks.ts`
Create typed factories, resetting fresh spies/signals for each call:
- App services: `createUiServiceMock`, `createLayoutServiceMock`, `createProductsServiceMock`, `createRecipiesServiceMock`, `createUserDataServiceMock`, `createUserServiceMock`, `createAuthServiceMock`, `createFiltersServiceMock`, `createDataMappingServiceMock`, `createCommentsServiceMock`, `createShoppingListServiceMock`, `createDialogsServiceMock`, `createTableServiceMock`, `createAdminServiceMock`, `createCalendarServiceMock`, `createSaveAsPdfServiceMock`.
- API services: `createAuthApiServiceMock`, `createProductsApiServiceMock`, `createRecipiesApiServiceMock`, `createCommentsApiServiceMock`; return `Subject`/`of` values controlled by the caller.
- Ionic: `createModalControllerMock`, `createActionSheetControllerMock`, `createToastControllerMock`, `createGestureControllerMock`, `createDomControllerMock`; overlay mocks expose `present`, `dismiss`, `onWillDismiss`, `onDidDismiss`, and configurable `role`/`data`.
- Angular: `createRouterMock`, `createActivatedRouteMock`, `createHttpClientMock`, `createElementRefMock`, `createNgZoneMock`.
- Model fixtures/helpers: minimal typed product, ingredient, recipe, calendar item, comment, shopping-list, and user factories; accept partial overrides.

Firebase and Capacitor module mocks remain per spec (`vi.mock('firebase/auth')`, `vi.mock('firebase/storage')`, or `vi.mock('@bcyesil/capacitor-plugin-printer')`) so tests can assert module calls; do not centralize global vi-hoisting code in `mocks.ts`.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network state: every service-component test must represent pending, success, empty, and rejected requests; no test may call a live endpoint.
- Ionic flow: mocked overlays must preserve Ionic dismissal semantics (`role`/`data`) and use `waitForAsync`/`fixture.whenStable()` where templates initialize overlays.
- Capacitor/native: printer, gestures, keyboard/status APIs, and future plugins are mocked or skipped on web; no native invocation is permitted in jsdom.
- Safe area/viewport: provide deterministic `window.innerWidth`, `innerHeight`, and `resize` behavior; tests must not depend on physical viewport or CSS safe-area values.

## 4. Testing Plan
- `npx vitest run` discovers all `*.spec.ts` files headlessly.
- Zone setup is loaded once; Angular compiler setup is deterministic.
- A smoke render of `AppComponent` verifies the harness, while providing all application, Ionic, router, Firebase, and child dependencies explicitly.
- Each shared factory is independently overridable and returns a fresh object without shared spy history.

## 5. Step-by-Step Implementation Tasks
- [x] Configure `vite.config.ts`, `tsconfig.spec.json`, and `src/test-setup.ts` for Vitest + Angular.
- [x] Create strict typed factories in `src/testing/mocks.ts` and export a barrel-compatible API for later specs.
- [x] Add deterministic viewport, overlay, router, HTTP, and fixture utilities required by the sequence below.
- [x] Replace the `AppComponent` smoke harness dependencies with shared mocks and prove it renders.
- [x] Run `npx vitest run` and `npm run build` with zero errors before starting `002-*`.
