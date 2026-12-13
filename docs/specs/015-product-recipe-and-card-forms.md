# Feature Spec: Product, Ingredient, and Recipe Card Controls

## 1. Goal & User Flow
Protect reusable product entry, hiding recipes, ingredient display/editing, and navigation/actions from recipe cards.

## 2. Architecture & State

### Exact files to cover
- `src/app/shared/components/add-product-form/add-product-form.component.ts`
- `src/app/shared/components/add-recipy-to-no-show/add-recipy-to-no-show.component.ts`
- `src/app/shared/components/ingredient/ingredient.component.ts`
- `src/app/shared/components/recipe-card/recipe-card.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createProductsServiceMock`, `createUiServiceMock`, `createUserDataServiceMock`, `createRecipiesServiceMock`, `createDataMappingServiceMock`, `createModalControllerMock`, `createRouterMock`, and `createActivatedRouteMock`.
- Add product/user/recipe fixtures with sparse optional density, portion, collection, and ingredient fields.
- Modal mock must resolve the calendar modal with configurable `role/data`.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: invalid forms and no-show actions work locally; pending service writes must prevent duplicate submission where current behavior intends it, and errors remain visible.
- Ionic navigation: recipe-card details route only for the selected card; calendar action opens a modal, then returns to the originating route on cancel.
- Capacitor: none; no haptics/orientation calls in this batch.
- Safe area/viewport: cards and ingredient actions must be tested for long text/compact mode without assuming desktop width; overlays rely on Ionic insets.

## 4. Testing Plan
- `AddProductFormComponent`: initialization, validators, numeric boundaries, unit/type labels, submit, clear, duplicate click, and service rejection.
- `AddRecipyToNoShowComponent`: toggle on/off once, missing IDs, existing membership, and failed persistence rollback/current behavior.
- `IngredientComponent`: foreign-unit filtering, unit/text labels, missing product, unit change, option actions, and output payload identity.
- `RecipeCardComponent`: card-state cycle/reset, route construction, modal open/cancel/confirm, product/unit text lookup, long lists, and no mutation of the recipe input.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass tests for `src/app/shared/components/add-product-form/add-product-form.component.ts`.
- [ ] Add and pass tests for `src/app/shared/components/add-recipy-to-no-show/add-recipy-to-no-show.component.ts`.
- [ ] Add and pass tests for `src/app/shared/components/ingredient/ingredient.component.ts`.
- [ ] Add and pass tests for `src/app/shared/components/recipe-card/recipe-card.component.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
