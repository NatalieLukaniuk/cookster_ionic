# Feature Spec: Application, Calendar, and Shopping-List Integration

## 1. Goal & User Flow
Complete Stage 1 by characterizing the three highest-level integrations: app startup/auth bootstrapping, calendar actions/export, and shopping-list interaction.

## 2. Architecture & State

### Exact files to cover
- `src/app/app.component.ts`
- `src/app/pages/calendar/calendar.page.ts`
- `src/app/pages/shopping-list/shopping-list.page.ts`

### Required mocks in `src/testing/mocks.ts`
- `createAuthServiceMock`, `createDialogsServiceMock`, `createRouterMock`, `createLayoutServiceMock`, `createUiServiceMock`, `createProductsServiceMock`, `createRecipiesServiceMock`, `createUserDataServiceMock`, `createCommentsServiceMock`, `createCalendarServiceMock`, `createShoppingListServiceMock`, and all Ionic overlay controllers.
- Router event stream must allow navigation-start/end emissions and URL state; modal/action-sheet mocks return configurable role/data.
- `AppComponent` Firebase modules require `vi.mock('firebase/app')` and `vi.mock('firebase/auth')`; assert initialization and auth setup without a real project.
- Shopping sliding-item helpers expose `close`, `getSlidingRatio`, and an ID for the interacted item.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: startup loads in a defined sequence and does not discard cached user state on temporary failure; calendar/list pages retain visible state on failed modal persistence.
- Ionic navigation: cover route-change UI state, login/logout redirects, calendar modal actions, shopping-list tabs, edit dialogs, calendar import, and no duplicate pushes.
- Capacitor: printer and any native plugin are mocked transitively; app-level startup must not access a native device. Respect Android/iOS back/overlay semantics through Ionic dismissal results.
- Safe area/viewport: each routed view retains `ion-header`/`ion-content`/`ion-footer`; scrolling, tabs, slide items, and modal footers are characterized at phone and wide-screen state without hard-coded insets.

## 4. Testing Plan
- `AppComponent`: Firebase initialization once, auth subscription login/logout, load-data ordering, route events, sidebar/layout state, logout confirmation, repeated navigation, and cleanup.
- `CalendarPage`: recipe/comment/reminder action selection, modal payload/dismiss roles, calendar day, add/update, and PDF preview/export navigation.
- Shopping-list page: initial list, tab and bought/not-bought filters, swipe, custom item, remove bought, calendar add, list switching/create/edit amount, modal cancellation, and sliding item close.
- Integration tests assert service calls and local state but stub complex child templates; child behavior is covered by prior specs.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass app-level Firebase/router tests for `src/app/app.component.ts`.
- [x] Add and pass modal/calendar action tests for `src/app/pages/calendar/calendar.page.ts`.
- [x] Add and pass comprehensive list-flow tests for `src/app/pages/shopping-list/shopping-list.page.ts`.
- [x] Run the complete `npx vitest run` suite and `npm run build` with zero errors.
- [x] Record any newly discovered behavior gaps in this spec without changing production code during Stage 1.

## 6. Characterized Behavior Gaps (No Production Changes)
- `AppComponent` does not tear down its router event subscription when destroyed; a later `NavigationEnd` still updates route state. The auth-state unsubscribe callback is also not retained.
- App logout delegates directly to `AuthService` without presenting a confirmation dialog.
- Calendar comment creation normalizes the current date via local date fields and UTC construction. In the UTC+02 test environment, the displayed input date's ISO time is shifted forward two hours.
- `ShoppingListPage.onSwiped` mutates the cached shopping-list item before calling persistence. If persistence throws, the visible cached state remains changed despite the failed save.
- Calendar and shopping-list page templates contain their shared `app-header` and `ion-content`, but no page-level `ion-footer`; phone/wide-screen safe-area behavior and modal footer layout remain uncharacterized here.
