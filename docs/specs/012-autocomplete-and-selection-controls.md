# Feature Spec: Autocomplete and Selection Controls

## 1. Goal & User Flow
Protect text/product selection, Ionic date selection, and recipe group management while Stage 2 later replaces the legacy autocomplete implementation.

## 2. Architecture & State

### Exact files to cover
- `src/app/shared/components/input-with-autocomplete/input-with-autocomplete.component.ts`
- `src/app/shared/components/product-autocomplete/product-autocomplete.component.ts`
- `src/app/shared/components/multiple-dates-picker-modal/multiple-dates-picker-modal.component.ts`
- `src/app/shared/components/recipy-constructor/add-group-modal/add-group-modal.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createIonModalMock` for inline `IonModal` lifecycle/dismiss events.
- Add typed suggestion/product/date fixtures and an `emitIonicEvent(type, detail)` DOM helper only if `CustomEvent` setup is repetitive.
- No service, HTTP, Firebase, or Capacitor plugin mock is required.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: all controls use provided local suggestions; no fetch occurs on typing. Show the existing empty/no-result state.
- Ionic navigation: date/group controls are modal overlays and must close with the right role/data; autocomplete selection must not navigate.
- Capacitor: keyboard changes can emit events but require no native mock. Test repeated clear/select events without focus timing.
- Safe area/viewport: long option lists and long names must preserve selection events under narrow/short viewport conditions.

## 4. Testing Plan
- Autocomplete controls: no results, duplicate labels, exact/object selection, clear, stale selected value on source change, one output per selection, and new-product/"other" outputs.
- `MultipleDatesPickerModalComponent`: add/remove dates, duplicate dates, selection reset, cancel, confirm order, `onWillDismiss` roles, and invalid date detail.
- `AddGroupModalComponent`: existing group name changes, duplicates, whitespace, add/remove behavior, `areSetsEqual` usage, cancel, and confirm output cloning.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass tests for `src/app/shared/components/input-with-autocomplete/input-with-autocomplete.component.ts`.
- [x] Add and pass tests for `src/app/shared/components/product-autocomplete/product-autocomplete.component.ts`.
- [x] Add and pass tests for `src/app/shared/components/multiple-dates-picker-modal/multiple-dates-picker-modal.component.ts`.
- [x] Add and pass tests for `src/app/shared/components/recipy-constructor/add-group-modal/add-group-modal.component.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
