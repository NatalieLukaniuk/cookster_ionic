# Feature Spec: Recipe Detail Tabs and Approval

## 1. Goal & User Flow
Protect the full-recipe route, admin approval state, grouped ingredients, and portion recalculation.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/recipies/pages/full-recipy-page/full-recipy-page.component.ts`
- `src/app/shared/components/recipy-full-view/info-tab/info-tab.component.ts`
- `src/app/shared/components/recipy-full-view/ingredients-tab/ingredients-tab.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createRecipiesServiceMock`, `createUserDataServiceMock`, `createUiServiceMock`, `createDataMappingServiceMock`, `createRouterMock`, and `Title` mock.
- Fixtures include admin/member roles, approval state, portions, grouped/ungrouped ingredients, missing products, and invalid amounts.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: cached details remain readable; approval/update failure leaves existing checked state and error feedback untouched.
- Ionic navigation: edit/approval routes use the recipe ID and preserve the expected back stack. Missing recipe does not throw during rendering.
- Capacitor: none.
- Safe area/viewport: ingredients and info tabs scroll within `ion-content`; long ingredient/group names stay semantically associated with amounts at narrow widths.

## 4. Testing Plan
- Full recipe page: initialization, missing recipe, title update/restore, navigate edit, approve once, failure, and `ngOnDestroy` cleanup.
- Info tab: admin/member approval visibility, click delegation, checked state, missing author/date, and no mutation for unauthorized users.
- Ingredients tab: grouping order, ungrouped items, portion scaling, zero/base portions, unknown product, unit conversion, and no input mutation.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass tests for `full-recipy-page.component.ts`.
- [x] Add and pass tests for `info-tab.component.ts`.
- [x] Add and pass tests for `ingredients-tab.component.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
