# Feature Spec: Calendar and Shopping-List Workflows

## 1. Goal & User Flow
Protect the multi-step flow from viewing portions/calendar recipes to adding ingredients and complete products into shopping lists.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/calendar/components/view-recipies/view-recipies.component.ts`
- `src/app/pages/calendar/components/add-recipy-to-calendar-modal/add-recipy-to-calendar-modal.component.ts`
- `src/app/pages/shopping-list/components/add-to-list-modal/add-to-list-modal.component.ts`
- `src/app/pages/shopping-list/components/ingredients-for-dates-array/ingredients-for-dates-array.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createCalendarServiceMock`, `createDialogsServiceMock`, `createUserDataServiceMock`, `createRecipiesServiceMock`, `createFiltersServiceMock`, `createDataMappingServiceMock`, `createShoppingListServiceMock`, `createProductsServiceMock`, and `createModalControllerMock`.
- Infinite-scroll helpers must expose `complete`, `target.complete`, and disabled-state assertions.
- Add `createScrollEventMock` and synthetic `IonContent.scrollToTop/scrollEvents` behavior.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: cached recipes/lists remain usable; persistence errors must not advance the modal step or duplicate items. Pending writes must prevent double confirm.
- Ionic navigation: all steps are overlay-managed; cancel/back returns the parent page and confirm dismisses once with expected data.
- Capacitor: none directly. Infinite scroll, dates, and modal presentation use Ionic mocks.
- Safe area/viewport: test last-item loading, scroll restoration, and sticky headers through semantic scroll callbacks at short viewports.

## 4. Testing Plan
- `ViewRecipiesComponent`: portions, selected recipe, segment switching, empty selection, and dialog calls.
- Add-recipe calendar modal: initialization/filtering/paging/scroll, step transitions, date/amount/portion events, add vs update paths, repeated confirm, and invalid recipe/date rejection.
- Add-to-shopping modal: list selection/change/delete/add, cancellation, empty custom list, recipe name/date formatting, and rejected persistence.
- Ingredients-for-dates: tree build, recipe/date aggregation, coefficients, already-added state, add/remove/amount in list, scroll recording/restoration, teardown, and duplicate ingredients.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass tests for `view-recipies.component.ts`.
- [ ] Add and pass multi-step tests for `add-recipy-to-calendar-modal.component.ts`.
- [ ] Add and pass tests for `add-to-list-modal.component.ts`.
- [ ] Add and pass tests for `ingredients-for-dates-array.component.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
