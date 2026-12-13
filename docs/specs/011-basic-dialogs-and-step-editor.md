# Feature Spec: Basic Dialogs and Step Editor

## 1. Goal & User Flow
Protect simple embedded Ionic modals and recipe-step entry before testing larger recipe workflows.

## 2. Architecture & State

### Exact files to cover
- `src/app/shared/components/dialogs/input-dialog/input-dialog.component.ts`
- `src/app/shared/components/dialogs/controller-input-dialog/controller-input-dialog.component.ts`
- `src/app/shared/components/dialogs/controller-list-select-dialog/controller-list-select-dialog.component.ts`
- `src/app/shared/components/recipy-constructor/add-step/add-step.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createModalControllerMock` with configurable dismissal and `dismiss` spy.
- Add typed `createIonModalMock` only if tests call `IonModal.present/dismiss` directly.
- No Firebase/HTTP/Capacitor mocks are needed.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: all state is local; submission remains usable offline.
- Ionic navigation: confirm/cancel dismiss the current overlay only and return the expected role/data; they must not pop a routed page.
- Capacitor: modal tests use Ionic mocks on web; no keyboard plugin dependency. Test keyboard-safe text entry with long values and no autofocus assumption.
- Safe area/viewport: do not assert physical insets; verify dialog content is owned by Ionic and remains usable in short viewports via template state.

## 4. Testing Plan
- `InputDialogComponent`: initial input, dismissal event, confirm/cancel output, clearing, empty/whitespace value, and duplicate dismiss protection.
- `ControllerInputDialogComponent`: initial props, valid/invalid/empty input, `cancel` vs `confirm` role and data.
- `ControllerListSelectDialogComponent`: default/no selection, selected item payload, empty list, and cancel without data mutation.
- `AddStepComponent`: add once, trimmed/current step behavior, required/empty step rejection, clear/reset, and output immutability.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass tests for `src/app/shared/components/dialogs/input-dialog/input-dialog.component.ts`.
- [x] Add and pass tests for `src/app/shared/components/dialogs/controller-input-dialog/controller-input-dialog.component.ts`.
- [x] Add and pass tests for `src/app/shared/components/dialogs/controller-list-select-dialog/controller-list-select-dialog.component.ts`.
- [x] Add and pass tests for `src/app/shared/components/recipy-constructor/add-step/add-step.component.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
