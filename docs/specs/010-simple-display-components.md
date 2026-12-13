# Feature Spec: Simple Display Components Characterization

## 1. Goal & User Flow
Protect low-dependency rendering used for comments, images, loading state, and calendar timeline recipe entries.

## 2. Architecture & State

### Exact files to cover
- `src/app/comments/comment/comment.component.ts`
- `src/app/shared/components/image/image.component.ts`
- `src/app/shared/components/loading-overlay/loading-overlay.component.ts`
- `src/app/pages/calendar/components/calendar-timeline-recipy/calendar-timeline-recipy.component.ts`

### Required mocks in `src/testing/mocks.ts`
- No domain-service mock is required.
- Add typed comment, image URL/blob, calendar-recipe, and `ComponentFixture<T>` helper support if reusable.
- Loading text/icon inputs must be passed as values rather than global providers.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: image source failure/empty data and loading state remain renderable offline; do not fetch image URLs.
- Ionic flow: these are embedded primitives, not routed pages. Assert events without route side effects.
- Capacitor: none.
- Safe area/viewport: loading overlay covers the Ionic content without hard-coded coordinates; timeline item text truncates at narrow widths without test assumptions about pixels.

## 4. Testing Plan
- `CommentComponent`: author/body/date/reply/selection rendering and `buttonClicked` output payload once per event.
- `ImageComponent`: each `ImageType`, missing source, source change on `ngOnChanges`, fallback behavior, and stale prior URL removal.
- `LoadingOverlayComponent`: visible/hidden inputs, empty/default text, and no timer side effects after destruction.
- `CalendarTimelineRecipyComponent`: missing/complete calendar recipe, title/time/portion rendering, and event forwarding without mutation.

## 5. Step-by-Step Implementation Tasks
- [x] Add and pass tests for `src/app/comments/comment/comment.component.ts`.
- [x] Add and pass tests for `src/app/shared/components/image/image.component.ts`.
- [x] Add and pass tests for `src/app/shared/components/loading-overlay/loading-overlay.component.ts`.
- [x] Add and pass tests for `src/app/pages/calendar/components/calendar-timeline-recipy/calendar-timeline-recipy.component.ts`.
- [x] Run `npx vitest run` and `npm run build` with zero errors.
