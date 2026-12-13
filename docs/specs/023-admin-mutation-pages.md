# Feature Spec: Admin Mutation Pages

## 1. Goal & User Flow
Protect admin-only workflows for adding/updating products and applying scripted recipe/product corrections.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/admin/pages/add-product/add-product.component.ts`
- `src/app/pages/admin/pages/products/products.component.ts`
- `src/app/pages/admin/pages/recipies/recipies.component.ts`
- `src/app/pages/admin/pages/update-products/update-products.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createProductsServiceMock`, `createRecipiesServiceMock`, `createUiServiceMock`, `createTableServiceMock`, and `createAdminServiceMock`.
- Provide typed `UntypedFormControl/FormGroup` helper events and a call-countable long-run script mock.
- No Firebase/Capacitor controller mock is needed; all persistence is service-mediated.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: batch work is controlled by service outcomes; errors stop or record the run according to current behavior, and UI loading resets. No real backend writes.
- Ionic navigation: these pages remain under admin routing; no success path may unexpectedly navigate.
- Capacitor: none.
- Safe area/viewport: tables/forms must be reachable in narrow admin screens; tests focus on segmented/tab state and horizontal-table callbacks.

## 4. Testing Plan
- Add-product page delegates to child/form and exposes cached products without side effects.
- Products page: run/recursive/update script calls, empty lists, partial errors, progress/loading, and exactly-once stopping.
- Recipes page: recipe update recursion, value correction, gram/liter conversion, invalid/missing density, and unrelated recipe preservation.
- Update-products: form selection/init, dirty-change detection, submit, unchanged submit, unit/type labels, no selection, and service rejection.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass tests for `src/app/pages/admin/pages/add-product/add-product.component.ts`.
- [ ] Add and pass tests for `src/app/pages/admin/pages/products/products.component.ts`.
- [ ] Add and pass tests for `src/app/pages/admin/pages/recipies/recipies.component.ts`.
- [ ] Add and pass tests for `src/app/pages/admin/pages/update-products/update-products.component.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
