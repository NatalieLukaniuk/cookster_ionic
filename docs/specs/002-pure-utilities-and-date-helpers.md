# Feature Spec: Pure Utilities and Date Helpers Characterization

## 1. Goal & User Flow
Protect deterministic utilities used across recipe comparison, preferences, numeric validation, and calendar scheduling. These functions have no direct Ionic navigation flow.

## 2. Architecture & State

### Exact files to cover
- `src/app/services/comparison.ts`
- `src/app/shared/constants.ts`
- `src/app/services/utils.ts`
- `src/app/pages/calendar/calendar.utils.ts`

### Dependencies and mocks in `src/testing/mocks.ts`
- No service, Firebase, HTTP, Capacitor, or Ionic controller mocks are required.
- Add typed `fixedDate(...)` and `freezeClockAt(...)` test utilities only if the Vitest environment does not already provide them; restore system time after every date test.
- Use fixture factories from Spec 001 for calendar objects rather than ad-hoc `any` values.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: pure tests must remain independent of network state.
- Navigation: assert no route or overlay side effects.
- Capacitor: none; this batch must run unchanged on web and native CI.
- Safe area/viewport: no layout assertions; date tests use an explicit timezone/clock so device locale cannot affect results.

## 4. Testing Plan
- `comparison.ts`: deep equality for primitive, reordered, nested, null, and structurally differing objects/arrays; verify inputs are not mutated and duplicates remain meaningful.
- `constants.ts`: `AVERAGE_PORTION`, separators, debounce value, widths, and `areSetsEqual` for same values in different order, duplicate sets, and unequal values.
- `services/utils.ts`: `isValidNumber` accepts finite numeric strings/numbers and rejects blank, `NaN`, `Infinity`, malformed, `null`, and `undefined` inputs according to current behavior.
- `calendar.utils.ts`: date-before/after/equality, start/end-of-day, parsing, same-day, and boundary behavior at midnight; capture existing `moment` semantics before Stage 2 replacement.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass the spec for `src/app/services/comparison.ts`.
- [x] Add and pass the spec for `src/app/shared/constants.ts`.
- [x] Add and pass the spec for `src/app/services/utils.ts`.
- [x] Add and pass the spec for `src/app/pages/calendar/calendar.utils.ts`, including midnight boundaries and frozen time.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
