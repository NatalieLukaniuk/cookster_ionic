# Feature Spec: Filters, Comments, and Calendar Choice Components

## 1. Goal & User Flow
Protect the composed filter modal, comment thread interactions, portion selection, and calendar-day navigation.

## 2. Architecture & State

### Exact files to cover
- `src/app/filters/components/filters/filters.component.ts`
- `src/app/comments/comments-block/comments-block.component.ts`
- `src/app/pages/calendar/components/add-recipy-to-calendar-modal/recipy-in-calendar-select-portions-and-amount/recipy-in-calendar-select-portions-and-amount.component.ts`
- `src/app/pages/calendar/components/calendar-day-selector/calendar-day-selector.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createProductsServiceMock`, `createRecipiesServiceMock`, `createUserDataServiceMock`, `createFiltersServiceMock`, `createDataMappingServiceMock`, `createCommentsServiceMock`, `createDialogsServiceMock`, and `createCalendarServiceMock`.
- `createIonModalMock`/input event helpers for component-owned modals.
- Comment fixtures include nested replies, selection state, and long body text; calendar fixtures include date rollover.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: filters and day navigation use cached state; comment submit/delete failures remain visible and restore prior selection. Portion changes are local until confirmed.
- Ionic navigation: modal cancel/confirm does not pop the parent route; day selection updates state only.
- Capacitor: no native calls. Keyboard and long-press are simulated through DOM events.
- Safe area/viewport: filter/comment scrolling stays inside `ion-content`; previous/next and quantity controls remain reachable at narrow widths.

## 4. Testing Plan
- Filters: include/exclude interactions, modal confirm/cancel, display product text, no products, and no mutation before confirmation where applicable.
- Comments: save/reply/cancel, identify replies, selection and long-press cancellation, open/close, delete confirmation, and destroy cleanup.
- Portions/amount: initialization, synchronization, zero/negative/decimal boundaries, one output per change, and missing ingredient calculation data.
- Day selector: previous/next date exactly once and service failure/empty data behavior.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass tests for `src/app/filters/components/filters/filters.component.ts`.
- [ ] Add and pass tests for `src/app/comments/comments-block/comments-block.component.ts`.
- [ ] Add and pass tests for `recipy-in-calendar-select-portions-and-amount.component.ts`.
- [ ] Add and pass tests for `src/app/pages/calendar/components/calendar-day-selector/calendar-day-selector.component.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
