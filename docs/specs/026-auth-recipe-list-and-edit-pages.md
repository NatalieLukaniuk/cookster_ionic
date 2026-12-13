# Feature Spec: Authentication and Recipe List/Edit Pages

## 1. Goal & User Flow
Protect login/registration routing, recipe-list pagination, and loading an existing recipe for editing.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/login/login.page.ts`
- `src/app/pages/login/register/register.page.ts`
- `src/app/pages/recipies/pages/all-recipies-page/recipies.page.ts`
- `src/app/pages/recipies/pages/edit-recipy/edit-recipy.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createAuthServiceMock`, `createRouterMock`, `createActivatedRouteMock`, `createFiltersServiceMock`, `createRecipiesServiceMock`, `createUserDataServiceMock`, `createLayoutServiceMock`, and `createUiServiceMock`.
- Infinite-scroll mock with `complete`; add typed form and recipe fixtures.
- Firebase is mocked below `AuthService`; page tests do not mock Firebase modules directly.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: invalid credentials and registration/service rejection show the current error state without navigating. Recipe lists preserve loaded pages while another page request is pending/fails.
- Ionic navigation: login/register success target, return URL, registration/login links, and edit routing must match existing `Router` calls. Avoid hidden default navigation on component creation.
- Capacitor: no direct plugin; keyboard submission is represented by form events.
- Safe area/viewport: lists load/scroll within Ionic content; login inputs/buttons remain semantically accessible in short viewports.

## 4. Testing Plan
- Login/register: initialization/validators, submit once, invalid form, success/failure, go-registration, and return/query route behavior.
- Recipe list: scrolling, go-top, infinite paging, empty list, current filters, duplicate complete event, and no API write.
- Edit recipe: selects recipe from route/store, missing ID/recipe, draft/current mode, and does not save merely by rendering.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass tests for `src/app/pages/login/login.page.ts`.
- [x] Add and pass tests for `src/app/pages/login/register/register.page.ts`.
- [x] Add and pass tests for `src/app/pages/recipies/pages/all-recipies-page/recipies.page.ts`.
- [x] Add and pass tests for `src/app/pages/recipies/pages/edit-recipy/edit-recipy.component.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
