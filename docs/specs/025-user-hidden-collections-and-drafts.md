# Feature Spec: Hidden Recipes, Collections, and Drafts

## 1. Goal & User Flow
Protect showing/restoring hidden recipes, managing collections, and editing/deleting recipe drafts.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/user/components/hidden-recipies/hidden-recipies.component.ts`
- `src/app/pages/user/components/manage-collections/manage-collections.component.ts`
- `src/app/pages/draft-recipies/draft-recipies.page.ts`
- `src/app/pages/draft-recipies/pages/edit-draft/edit-draft.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createRecipiesServiceMock`, `createUserDataServiceMock`, `createRouterMock`, `createActivatedRouteMock`, and `createModalControllerMock`/inline modal mock for collection input.
- Infinite-scroll helper from Spec 022.
- Add draft recipe, hidden recipe, and duplicate/empty collection fixtures.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: cached hidden recipes/drafts remain visible; failed delete/update keeps the item visible. Collection names persist only after success.
- Ionic navigation: draft edit routes with the draft ID; delete/cancel remains on the list. Inline dialogs do not push a new route.
- Capacitor: none.
- Safe area/viewport: paginated lists and footer/modal actions remain usable with long titles; test infinite-scroll completion, not layout pixels.

## 4. Testing Plan
- Hidden recipes: initial page, infinite-scroll completion, empty filtered results, hidden-ID filtering, and repeated load.
- Collections: add, trim/empty/duplicate names, cancel, initial ordering, and failed update behavior.
- Draft list: edit route/query params, delete confirmation/action, no draft, duplicate clicks, and failed delete.
- Edit draft: selects route ID, handles missing/stale draft, exposes constructor mode/data, and emits no save side effect before child action.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass tests for `src/app/pages/user/components/hidden-recipies/hidden-recipies.component.ts`.
- [x] Add and pass tests for `src/app/pages/user/components/manage-collections/manage-collections.component.ts`.
- [x] Add and pass tests for `src/app/pages/draft-recipies/draft-recipies.page.ts`.
- [x] Add and pass tests for `src/app/pages/draft-recipies/pages/edit-draft/edit-draft.component.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
