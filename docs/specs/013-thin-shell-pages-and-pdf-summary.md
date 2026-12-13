# Feature Spec: Thin Shell Pages and PDF Summary

## 1. Goal & User Flow
Protect the route shells for adding a recipe and entering/administering comments, plus a simple calendar PDF recipe summary, where most behavior is delegated to child components.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/add-recipy/add-recipy.page.ts`
- `src/app/pages/admin/admin.page.ts`
- `src/app/pages/admin/pages/recipies-comments/recipies-comments.component.ts`
- `src/app/pages/calendar/components/save-calendar-as-pdf-preview/calendar-pdf-preview-short-recipy/calendar-pdf-preview-short-recipy.component.ts`

### Required mocks in `src/testing/mocks.ts`
- No domain-service or controller mocks for component creation unless template dependencies cannot be shallow-rendered.
- Provide a standard `createRoutedComponent` test helper with `RouterTestingModule`-equivalent `provideRouter([])` and child component stubs.
- Use typed calendar-recipe fixtures.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: shells render their child UI and empty summary state without making requests themselves.
- Ionic navigation: verify each route component instantiates and contains the expected `ion-header`/`ion-content`/`ion-footer` ownership; delegated links are tested in their components.
- Capacitor: none.
- Safe area/viewport: assert structural Ionic wrappers rather than CSS coordinates; summaries remain readable for long names and missing times.

## 4. Testing Plan
- Add-recipe and admin route shells create without action, expose expected child/router outlet, and do not fetch data.
- Recipe-comments shell runs its initialization path once and renders empty and populated cases.
- PDF short summary renders title, date/time/portion fields, handles missing optional data, and does not mutate its input.
- Assert no unexpected console errors from Ionic custom-element initialization.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass the route-shell spec for `src/app/pages/add-recipy/add-recipy.page.ts`.
- [x] Add and pass the route-shell spec for `src/app/pages/admin/admin.page.ts`.
- [x] Add and pass the spec for `src/app/pages/admin/pages/recipies-comments/recipies-comments.component.ts`.
- [x] Add and pass the spec for `calendar-pdf-preview-short-recipy.component.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
