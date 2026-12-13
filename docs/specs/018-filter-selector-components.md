# Feature Spec: Filter Selector Components

## 1. Goal & User Flow
Protect the controls for choosing collections, dish tags, sorting, and removing active filters from the recipe list.

## 2. Architecture & State

### Exact files to cover
- `src/app/filters/components/collection-selector/collection-selector.component.ts`
- `src/app/filters/components/dish-type-selector/dish-type-selector.component.ts`
- `src/app/filters/components/sorting-filter/sorting-filter.component.ts`
- `src/app/filters/components/active-filters-widget/active-filters-widget.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createFiltersServiceMock` must expose typed filter signals plus spies for every toggle/reset method.
- `createProductsServiceMock` and `createDataMappingServiceMock` for active-filter product/ingredient labels.
- Add model fixtures for all sorting options and duplicate tags/ingredients/collections.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: all selectors act on cached filter/product state and render empty chips when no filters exist.
- Ionic navigation: selectors stay within the filter modal/list and do not navigate.
- Capacitor: none.
- Safe area/viewport: chips and selector labels must wrap/truncate semantically on narrow screens; tests assert accessible labels/outputs, not CSS dimensions.

## 4. Testing Plan
- Collection and dish selectors: checked/unchecked events, duplicate IDs, unknown enum/collection, and exact service method delegation.
- Sorting: option labels, every sorting field/direction, toggle direction, and stale current sort.
- Active filters: remove each filter category, clear search/sorting, readable tags/product names, unknown IDs, and one service call per action.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass tests for `src/app/filters/components/collection-selector/collection-selector.component.ts`.
- [x] Add and pass tests for `src/app/filters/components/dish-type-selector/dish-type-selector.component.ts`.
- [x] Add and pass tests for `src/app/filters/components/sorting-filter/sorting-filter.component.ts`.
- [x] Add and pass tests for `src/app/filters/components/active-filters-widget/active-filters-widget.component.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
