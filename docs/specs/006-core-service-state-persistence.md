# Feature Spec: Core Service State Persistence and Formatting

## 1. Goal & User Flow
Protect cached domain state for products, users, comments, and product-aware unit display before those services are refactored.

## 2. Architecture & State

### Exact files to cover
- `src/app/services/products.service.ts`
- `src/app/services/user.service.ts`
- `src/app/comments/comments.service.ts`
- `src/app/shared/pipes/convert-to-selected-unit.pipe.ts`

### Required mocks in `src/testing/mocks.ts`
- `createProductsApiServiceMock`, `createAuthApiServiceMock`, `createCommentsApiServiceMock`, `createUiServiceMock`, `createUserDataServiceMock`, and `createProductsServiceMock` with signals/computed accessors.
- The product mock must expose product lookup by ID/name and a mutable `products`/`sortedProducts` signal.
- Use `Subject`-backed API calls to assert pending, next, complete, and error transitions separately.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: cover cached state while requests are pending, successful writes, empty lists, duplicate updates, and API rejection; no real request may run.
- Ionic navigation: none; UI loading/error notifications are delegated to `UiService` and must not route.
- Capacitor: no native plugin dependency.
- Safe area/viewport: none; component-free state tests must not touch layout.

## 4. Testing Plan
- `ProductsService`: load/sort/set flags, add/update, duplicate/new IDs, ingredient queue, local state timing, and UI loading/error transitions.
- `UserService`: load current/all user data, add/update details, delegate persistence to API, and avoid replacing a current user on rejected loads.
- `CommentsService`: load/add/delete, `moment` timestamp behavior, empty comments, concurrent API completion, and signal immutability.
- `ConvertToSelectedUnitPipe`: known/unknown product, density present/missing, zero amount, invalid unit, and pure repeated calls.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass the spec for `src/app/services/products.service.ts`.
- [x] Add and pass the spec for `src/app/services/user.service.ts`.
- [x] Add and pass the spec for `src/app/comments/comments.service.ts`.
- [x] Add and pass the spec for `src/app/shared/pipes/convert-to-selected-unit.pipe.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
