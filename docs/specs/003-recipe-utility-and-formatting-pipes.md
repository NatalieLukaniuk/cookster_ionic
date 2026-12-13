# Feature Spec: Recipe Utility and Formatting Pipes

## 1. Goal & User Flow
Lock down recipe-unit conversion, display formatting, preparation-time formatting, and last-prepared dates before legacy `moment` and calculation code is modernized.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/recipies/utils/recipy.utils.ts`
- `src/app/shared/pipes/last-prepared-date.pipe.ts`
- `src/app/shared/pipes/normalize-displayed-amount.pipe.ts`
- `src/app/shared/pipes/normalize-time.pipe.ts`

### Required mocks in `src/testing/mocks.ts`
- Add no service-controller mocks. Use typed `makeProduct`, `makeIngredient`, and `makeRecipy` fixtures from Spec 001.
- Add a `decimalCases` table for zero, negative, fractional, very small, and very large values when reused by tests.
- Provide `freezeClockAt` for relative date assertions; use a fixed locale/timezone and restore the clock.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: calculations and pipes must be deterministic with no service access.
- Navigation: none; assert pipes only transform their arguments.
- Capacitor: none; preserve web/native parity.
- Safe area/viewport: none. Numeric/date output must not vary with orientation or device locale beyond explicitly tested localization.

## 4. Testing Plan
- `recipy.utils.ts`: characterize density-based unit conversions, spoon/cup/item/bunch/pinch conversions, reverse conversions, grams/liters/milliliters, rounding/normalization, invalid or missing density, zero and negative inputs, calorie totals, preparation-time totals, ingredient/product lookup, default units, and liquid/food classification. Use table-driven tests around rounding boundaries.
- `last-prepared-date.pipe.ts`: invalid/missing date, today, recent past, month/year rollover, leap day, and relative-label compatibility with current `moment` behavior.
- `normalize-displayed-amount.pipe.ts`: zero, integers, fractions, decimals, tiny values, and `null`/`undefined` behavior.
- `normalize-time.pipe.ts`: zero, sub-minute, 60-minute rollover, multi-hour values, invalid values, and string/number inputs accepted by the current API.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass table-driven tests for `src/app/pages/recipies/utils/recipy.utils.ts`.
- [ ] Add and pass `src/app/shared/pipes/last-prepared-date.pipe.ts` tests.
- [ ] Add and pass `src/app/shared/pipes/normalize-displayed-amount.pipe.ts` tests.
- [ ] Add and pass `src/app/shared/pipes/normalize-time.pipe.ts` tests.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
