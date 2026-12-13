# Feature Spec: Recipe Constructor Workflow

## 1. Goal & User Flow
Protect the most complex recipe-authoring path: add ingredients/steps/preparations, reorder, upload, save drafts/new/edited recipes, and open the full recipe modal.

## 2. Architecture & State

### Exact files to cover
- `src/app/shared/components/recipy-constructor/add-ingredient/add-ingredient.component.ts`
- `src/app/shared/components/recipy-constructor/preps/preps.component.ts`
- `src/app/shared/components/recipy-constructor/recipy-constructor.component.ts`
- `src/app/shared/components/dialogs/recipy-modal/recipy-modal.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createRecipiesServiceMock`, `createUserDataServiceMock`, `createProductsServiceMock`, `createDataMappingServiceMock`, `createUiServiceMock`, `createModalControllerMock`, and `createDialogsServiceMock`.
- Add complete recipe/new-recipe/draft, ingredient, preparation, reorder-event, and uploaded-file-result fixtures.
- Ionic reorder helpers expose `ItemReorderEventDetail.complete(from/to)` behavior; no production gesture/controller is needed.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: draft/local state remains editable after save rejection; do not clear author input or emit duplicate writes. Existing recipe state survives failed upload/update.
- Ionic navigation: modal close does not mutate a recipe; route exits happen only on explicit successful save behavior. Back/destruction unsubscribes debounce/form effects.
- Capacitor: file upload itself remains mocked through its child component; no native picker is introduced.
- Safe area/viewport: constructor tabs, reorder actions, and save footer remain logically reachable in mobile/landscape state; tests do not depend on pixel scrolling.

## 4. Testing Plan
- Add ingredient: init with selected product, label/unit conversion, add/clear, group, zero/invalid amount, unknown product, and new-product delegation.
- Preps: input-to-group mapping, delete/select/add, empty/duplicate steps, and mutation isolation.
- Constructor: create/edit/draft patching, all form controls, tags/split/base, add/delete/reorder ingredient and step, prep editing, upload URL, recommended portion, payload collection, draft/new/update saving, duplicate submission, reset, equality checks, and failed writes.
- Recipe modal: initialization of recipe state and service dependencies, close role/data once, and no implicit save/delete on close.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass tests for `add-ingredient.component.ts`.
- [ ] Add and pass tests for `preps.component.ts`.
- [ ] Add and pass comprehensive constructor tests for `recipy-constructor.component.ts`.
- [ ] Add and pass tests for `recipy-modal.component.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
