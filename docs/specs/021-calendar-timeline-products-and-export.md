# Feature Spec: Calendar Timeline, Products, Preview, and Export

## 1. Goal & User Flow
Protect editing/deleting timeline entries, aggregating products for a day, opening recipe previews, and exporting the calendar preview.

## 2. Architecture & State

### Exact files to cover
- `src/app/pages/calendar/components/calendar-timeline-day/calendar-timeline-day.component.ts`
- `src/app/pages/calendar/components/products-per-day/products-per-day.component.ts`
- `src/app/pages/calendar/components/recipy-preview/recipy-preview.component.ts`
- `src/app/pages/calendar/components/save-calendar-as-pdf-preview/save-calendar-as-pdf-preview.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createUserDataServiceMock`, `createDialogsServiceMock`, `createDataMappingServiceMock`, `createShoppingListServiceMock`, `createCalendarServiceMock`, `createSaveAsPdfServiceMock`, `createModalControllerMock`, `createActionSheetControllerMock`, `createRouterMock`, and `createActivatedRouteMock`.
- Add fake DOM `scrollTo`, `scrollIntoView`, and element bounding boxes; control with a helper rather than production viewport values.
- Add time-zone/calendar fixtures and confirm/cancel overlay results.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: deletion/export/persistence failures retain previous local entries and do not close overlays unexpectedly; day products can be built from cached recipes.
- Ionic navigation: preview opens the routed full recipe, edit/delete opens overlays, and export remains on the preview page after success/failure.
- Capacitor: PDF capture is mocked. No printer invocation occurs on initialization.
- Safe area/viewport: timeline scrolling and "now" line are tested with synthetic positions; orientation changes must clean obsolete visual lines. Footer actions stay in the Ionic content flow.

## 4. Testing Plan
- `CalendarTimelineDayComponent`: day visual processing, now-line add/remove, scroll targets, top/height/background calculations, edit/comment action sheets, delete confirmation, midnight/no-overlap/overlap cases, and destroy cleanup.
- `ProductsPerDayComponent`: aggregate recipes/coefficients/ingredient text, duplicate ingredients, add/cancel list modal, no recipes, and missing products.
- `RecipyPreviewComponent`: initialization, active/passive times, edit/view/delete, overflow/formatting, route params, and cancelled deletion.
- PDF preview: grouped meal/comment times, sorting, empty preview, export target, and rejected/resolved capture.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass tests for `calendar-timeline-day.component.ts`.
- [ ] Add and pass tests for `products-per-day.component.ts`.
- [ ] Add and pass tests for `recipy-preview.component.ts`.
- [ ] Add and pass tests for `save-calendar-as-pdf-preview.component.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
