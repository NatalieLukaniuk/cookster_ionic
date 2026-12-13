# Feature Spec: Domain State Services Characterization

## 1. Goal & User Flow
Protect the central state and write operations that support authentication, recipe loading, family/user data, and product-to-recipe mapping.

## 2. Architecture & State

### Exact files to cover
- `src/app/services/data-mapping.service.ts`
- `src/app/services/auth.service.ts`
- `src/app/services/recipies.service.ts`
- `src/app/services/user-data.service.ts`

### Required mocks in `src/testing/mocks.ts`
- Complete `createProductsServiceMock`, `createRecipiesApiServiceMock`, `createAuthApiServiceMock`, `createUiServiceMock`, `createUserServiceMock`, `createUserDataServiceMock`, `createDataMappingServiceMock`, and `createFiltersServiceMock`.
- All writable state must be represented by real Angular signals in test factories, while methods remain `vi.fn()` spies.
- For Firebase Auth, each test must `vi.mock('firebase/auth')` with configurable `signInWithEmailAndPassword`, `createUserWithEmailAndPassword`, `signOut`, `onAuthStateChanged`, and `getAuth` exports. The returned user may be `null` and its methods must be typed.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: API/Firebase rejections must leave prior cached data intact where current behavior does so; verify loading/error cleanup on both success and failure.
- Ionic navigation: these services may expose auth state but must not contain hidden route navigation. Consumers own login/tabs transitions.
- Capacitor: no direct native calls; Firebase Auth mocks emulate native/web identically.
- Safe area/viewport: no layout behavior, but signal updates must be render-safe for Ionic page subscribers.

## 4. Testing Plan
- `DataMappingService`: product/ingredient lookup, missing product fallback, default units, amount coefficients, calorie totals, and invalid density/quantity boundaries.
- `AuthService`: register, login, logout, auth observer login/not-logged-in transitions, user role processing, errors, and duplicate/unexpected `null` auth emissions.
- `RecipiesService`: load/set flags/sorted state, add/update, filtered recipes, ingredient queue, failed API calls, and filtering dependencies.
- `UserDataService`: every user/preferences/no-show/family/collection/shopping/draft mutation plus calendar recipe/comment add-update-remove and old-data deletion; assert API receives complete cloned payloads and state is not partially mutated on failure.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass the spec for `src/app/services/data-mapping.service.ts`.
- [ ] Add and pass Firebase-mocked tests for `src/app/services/auth.service.ts`.
- [ ] Add and pass the spec for `src/app/services/recipies.service.ts`.
- [ ] Add and pass all mutation-path tests for `src/app/services/user-data.service.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
