# Feature Spec: User Settings Pages

## 1. Goal & User Flow
Protect removing old calendar data, family-member product preferences, generic preferences, and entry into the user-settings modal/page.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/user/components/clear-old-data/clear-old-data.component.ts`
- `src/app/pages/user/components/edit-family/edit-family.component.ts`
- `src/app/pages/user/components/generic-settings/generic-settings.component.ts`
- `src/app/pages/user/user.page.ts`

### Required mocks in `src/testing/mocks.ts`
- `createUserDataServiceMock`, `createProductsServiceMock`, `createDataMappingServiceMock`, `createRouterMock`, `createActivatedRouteMock`, and `createIonModalMock`.
- Add family-member, preference, role, collection, and date fixtures; debounce/fake-timer support from Vitest.
- No Firebase/Capacitor mock; all writes are service-mediated.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: cleanup/settings show an error and preserve prior preferences on failed writes; cached values remain visible while offline.
- Ionic navigation: `UserPage` opens/dismisses settings and uses route data; child components do not navigate independently.
- Capacitor: none. Native keyboard and modal resize are represented through Ionic events.
- Safe area/viewport: settings/footer buttons remain reachable in portrait/short landscape; content scroll state is not hard-coded.

## 4. Testing Plan
- Clear-old-data: inclusive/exclusive date cutoff, boundary at today, `moment` baseline, empty calendar, one removal per confirmed batch, and failed delete.
- Edit-family: debounced portion and preference changes, add/dismiss modal, product filter/check, tab changes, default portion percent, and destroy cancellation.
- Generic settings: each preference toggle, default portion update, debounce, invalid values, and no API write on identical values.
- User page: settings modal/route state, anonymous/loaded user, dismiss, and product text lookup.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass tests for `src/app/pages/user/components/clear-old-data/clear-old-data.component.ts`.
- [x] Add and pass tests for `src/app/pages/user/components/edit-family/edit-family.component.ts`.
- [x] Add and pass tests for `src/app/pages/user/components/generic-settings/generic-settings.component.ts`.
- [x] Add and pass tests for `src/app/pages/user/user.page.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
