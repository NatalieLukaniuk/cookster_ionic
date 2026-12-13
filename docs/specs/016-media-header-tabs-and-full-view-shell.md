# Feature Spec: Media, Header, Tabs, and Full-View Shell

## 1. Goal & User Flow
Protect shared app navigation, image upload output, tab visibility, and recipe full-view tab/portion orchestration.

## 2. Architecture & State

### Exact files to cover
- `src/app/shared/components/file-upload/file-upload.component.ts`
- `src/app/shared/components/header/header.component.ts`
- `src/app/tabs/tabs.page.ts`
- `src/app/shared/components/recipy-full-view/recipy-full-view.component.ts`

### Required mocks in `src/testing/mocks.ts`
- `createUserDataServiceMock`, `createRouterMock`, `createLayoutServiceMock`, and an activated `Role/User` fixture.
- In each Firebase Storage test, `vi.mock('firebase/storage')` with configurable `getStorage`, `ref`, and `uploadBytes`; resolve/reject uploads explicitly.
- Add a `makeFile` helper for empty, image, non-image, and oversized test files.

## 3. Ionic UI & Mobile Edge Cases
- Offline/network: file upload rejection must not emit a URL; header/tabs render from cached auth state. Full-view retains the last portions on temporary data loss.
- Ionic navigation: header login and tab routing use the existing URLs; no duplicate navigation. Routed views remain under `TabsPage` with Ionic back behavior delegated to the router.
- Capacitor: no direct upload plugin; Firebase Storage is fully mocked. Header resize uses browser events, not a device-information package.
- Safe area/viewport: tabs/header account for Ionic shell insets; test semantic wrappers/state at portrait/landscape widths, not coordinates.

## 4. Testing Plan
- `FileUploadComponent`: no file, valid image, invalid file, upload path/name, emitted download/output URL, error, and stale upload ordering.
- `HeaderComponent`: resize state, login navigation, authenticated/anonymous rendering, and repeated resize events.
- `TabsPage`: role/member-dependent tab visibility, absent user, and no direct navigation side effects on creation.
- `RecipyFullViewComponent`: input change, tab switching, portion propagation/clamping, layout classes, and no recipe mutation.

## 5. Step-by-Step Implementation Tasks
- [ ] Add and pass Firebase-mocked tests for `src/app/shared/components/file-upload/file-upload.component.ts`.
- [ ] Add and pass tests for `src/app/shared/components/header/header.component.ts`.
- [ ] Add and pass tests for `src/app/tabs/tabs.page.ts`.
- [ ] Add and pass tests for `src/app/shared/components/recipy-full-view/recipy-full-view.component.ts`.
- [ ] Run `npx vitest run` and `npm run build` with zero errors.
