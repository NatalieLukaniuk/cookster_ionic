# Feature Spec: HTTP API Services Characterization

## 1. Goal & User Flow
Characterize all REST-like API boundaries before upgrading Firebase tooling or changing service consumers. These services provide authentication-data, products, recipes, and comments; they do not own page navigation.

## 2. Architecture & State

### Exact files to cover
- `src/app/services/auth-api.service.ts`
- `src/app/services/products-api.service.ts`
- `src/app/services/recipies-api.service.ts`
- `src/app/comments/comments-api.service.ts`

### Required mocks in `src/testing/mocks.ts`
- `createHttpClientMock` must record `get`, `post`, `put`, `patch`, and `delete` calls and allow a controllable `Observable`/error response.
- Add no Ionic or Capacitor mock.
- Reuse typed user, product, recipe, and comment fixtures; avoid using partial implementation objects with missing required fields.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: assert URL/method/body without network I/O, propagation of HTTP errors, empty results, and retry responsibility remaining with consumers.
- Ionic navigation: none; API failures must not navigate or present UI.
- Capacitor: none. Native and web share the same HTTP contract.
- Safe area/viewport: none; these tests have no DOM dependencies.

## 4. Testing Plan
For each service, assert:
- Correct endpoint, HTTP verb, parameter/body serialization, and returned observable identity/value.
- Add/update/delete/get-by-id/list operations and ID/URL escaping behavior present in the current code.
- `null`, empty arrays, and backend error observables are passed through unchanged.
- Required IDs and payloads are not silently transformed.
- Recipe-only extras: `saveToIngredientsToAddArray` and `getIngredientsToAdd` preserve the existing backend path and payload.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass the spec for `src/app/services/auth-api.service.ts`.
- [ ] Add and pass the spec for `src/app/services/products-api.service.ts`.
- [ ] Add and pass the spec for `src/app/services/recipies-api.service.ts`.
- [ ] Add and pass the spec for `src/app/comments/comments-api.service.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
