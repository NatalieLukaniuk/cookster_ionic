# Feature Spec: Admin Table, Density, and Collection Controls

## 1. Goal & User Flow
Protect table display/sorting, product-density calculation, and a recipe's collection membership controls.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/admin/components/admin-table/admin-table.component.ts`
- `src/app/pages/admin/pages/density-calc/density-calc.component.ts`
- `src/app/pages/admin/pages/density-calc/density-calculator-widget/density-calculator-widget.component.ts`
- `src/app/shared/components/collections-action-sheet/collections-action-sheet.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createUserDataServiceMock` with user collections and recipe update spies.
- Add typed table-row/legend and density fixtures; `createActionSheetButton` is not required because buttons are ordinary Ionic data objects.
- No HTTP/Firebase/Capacitor mock.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: table and density calculations operate on cached rows; collection updates must represent pending/rejected persistence without silent checkbox drift.
- Ionic navigation: action-sheet selection does not navigate away; cancellation leaves memberships unchanged.
- Capacitor: none.
- Safe area/viewport: wide tables may horizontally scroll, while density and collection controls remain usable at narrow widths; test state, not pixel width.

## 4. Testing Plan
- `AdminTableComponent`: change detection, legend actions, stable sort directions, empty rows, invalid-number sorting, action/non-action columns, and displayed subset.
- Density page/widget: default product values, unit labels, conversion to grams/density, zero/negative/missing amount, and repeated input events.
- `CollectionsActionSheetComponent`: initial membership, add/remove, collection sorting/labels, empty collections, duplicate recipe IDs, dismissal without update, and one update call per mutation batch.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass the spec for `src/app/pages/admin/components/admin-table/admin-table.component.ts`.
- [ ] Add and pass the spec for `src/app/pages/admin/pages/density-calc/density-calc.component.ts`.
- [ ] Add and pass the spec for `density-calculator-widget.component.ts`.
- [ ] Add and pass the spec for `src/app/shared/components/collections-action-sheet/collections-action-sheet.component.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
