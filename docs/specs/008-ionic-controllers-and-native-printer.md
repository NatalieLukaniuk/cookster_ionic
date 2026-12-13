# Feature Spec: Overlay, Table, and Native Printer Characterization

## 1. Goal & User Flow
Protect shared dialogs, admin table construction, and printer invocation used by user confirmations and calendar export.

## 2. Architecture & State

### Exact files to cover
- `src/app/services/dialogs.service.ts`
- `src/app/services/save-as-pdf.service.ts`
- `src/app/pages/admin/services/table.service.ts`

### Required mocks in `src/testing/mocks.ts`
- `createActionSheetControllerMock`, `createToastControllerMock`, `createModalControllerMock`, and `createDataMappingServiceMock`.
- Overlay factories expose configurable dismissal results and reject `present` for error-path tests.
- For the printer, `vi.mock('@bcyesil/capacitor-plugin-printer', () => ({ Printer: { print: vi.fn() } }))` in the test; export its typed spy locally in the spec.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: local dialogs/toasts work offline; table building accepts empty/error-free cached data. Printer rejection is surfaced without losing preview state.
- Ionic navigation: overlays must not navigate; verify modal/action-sheet `role` and `data` forwarding exactly.
- Capacitor: `Printer.print` is mocked. Assert native is called only on explicit export and never while a component is constructed.
- Safe area: rendered overlays use Ionic's own safe-area behavior; tests should not assert pixel insets. Printer captures the intended element ID.

## 4. Testing Plan
- `DialogsService`: action button mapping, confirmation cancellation/confirmation, toast duration/message/dismiss behavior, modal presentation, components, and overlay failure propagation.
- `SaveAsPdfService`: target element, print options, one invocation per export, and rejected/resolved printer promise behavior.
- `TableService`: recipe/product column data, sorting/display labels, missing product/ingredient, date formatting (`moment` baseline), empty datasets, and dialog usage on exceptional rows.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass overlay-controller tests for `src/app/services/dialogs.service.ts`.
- [ ] Add and pass mocked-printer tests for `src/app/services/save-as-pdf.service.ts`.
- [ ] Add and pass table-building tests for `src/app/pages/admin/services/table.service.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
