# Feature Spec: Calendar Entry Selection Components

## 1. Goal & User Flow
Protect adding a calendar comment, selecting date/time, showing a compact recipe, and deriving the day wrapper from selected recipes.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/calendar/components/add-comment-to-calendar-modal/add-comment-to-calendar-modal.component.ts`
- `src/app/pages/calendar/components/add-recipy-to-calendar-modal/recipy-in-calendar-select-date/recipy-in-calendar-select-date.component.ts`
- `src/app/pages/calendar/components/add-recipy-to-calendar-modal/recipy-in-calendar-short-view/recipy-in-calendar-short-view.component.ts`
- `src/app/pages/calendar/components/calendar-smart-wrapper/calendar.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createModalControllerMock`, `createRecipiesServiceMock`, `createUserDataServiceMock`, and `createCalendarServiceMock`.
- Add calendar-date, recipe, meal-time, advance-preparation, and overflowing-recipe fixtures.
- No Firebase/Capacitor mock; freeze clock for date/time assertions.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: date/comment choice is local and retains user input during temporary service errors.
- Ionic navigation: modal cancel/confirm closes only the overlay and carries role/data; compact recipe click emits selection rather than routing itself.
- Capacitor: none. Native keyboard/date picker behavior is represented by Ionic events.
- Safe area/viewport: modal form/footer remain accessible in short viewports; overflowing calendar items remain represented without pixel-dependent calculations.

## 4. Testing Plan
- Add-comment modal: initial text/date, changed date, empty/whitespace validation, cancel, confirm, and one modal dismissal per action.
- Select-date: date/time normalization, timezone/midnight rollover, `fixTime` behavior, changed selection, duplicate events, and teardown.
- Short view: click output, active/passive/total preparation time, advance-preparation flag, and absent timing fields.
- Smart calendar wrapper: derives overflowing recipes, respects user/recipe empty state, and does not mutate sorted calendar inputs.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass tests for `add-comment-to-calendar-modal.component.ts`.
- [ ] Add and pass tests for `recipy-in-calendar-select-date.component.ts`.
- [ ] Add and pass tests for `recipy-in-calendar-short-view.component.ts`.
- [ ] Add and pass tests for `calendar-smart-wrapper/calendar.component.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
