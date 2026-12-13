# Feature Spec: Calendar and Admin Domain Services

## 1. Goal & User Flow
Protect calendar navigation state and density-change propagation before calendar UI and admin pages are tested.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/admin/services/admin.service.ts`
- `src/app/pages/calendar/calendar-reworked.service.ts`
- `src/app/pages/calendar/calendar.service.ts`
- `src/app/services/shopping-list.service.ts`

### Required mocks in `src/testing/mocks.ts`
- `createRecipiesServiceMock`, `createUserDataServiceMock`, `createCalendarServiceMock`, `createRouterMock`, and `createActivatedRouteMock`.
- Calendar and recipe state should use signals with resettable timestamps and arrays.
- Add typed shopping-list timestamp fixtures and a controllable route snapshot for query/route parameters.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: state transitions use cached recipes/user data; failed persistence remains an observable error and must not corrupt shopping timestamps.
- Ionic navigation: verify `CalendarService`/guard navigation, open/close stack behavior, and no duplicate route push. The guard permits/rejects the current route consistently.
- Capacitor: no direct plugin calls.
- Safe area/viewport: calendar day changes are data-only; assert no assumptions about pixel height or orientation.

## 4. Testing Plan
- `AdminService`: find affected recipes, detect density-change eligibility, update each affected recipe once, preserve unrelated recipes, and handle empty/no-change cases.
- `CalendarReworkedService`: set current day, clone date values, midnight/date rollover, and dependent computed current-day recipe data.
- `CalendarService` and guard: open/close recipes, duplicate open, empty stack, return URLs, allowed/disallowed activation, and route replacement.
- `ShoppingListService`: update list/timestamps, sort stable ties, load empty persisted timestamps, and preserve list state during rejected user-data persistence.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass tests for `src/app/pages/admin/services/admin.service.ts`.
- [x] Add and pass tests for `src/app/pages/calendar/calendar-reworked.service.ts`.
- [x] Add and pass tests for `src/app/pages/calendar/calendar.service.ts` and its guard.
- [x] Add and pass tests for `src/app/services/shopping-list.service.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
