# ADR-001: Testing Baseline, Legacy Library Removal & Framework Upgrade Path

- **Status:** Accepted
- **Date:** 2026-12-12

## Context
`cookster` runs on Angular 18.2, Ionic 8.4, and Capacitor 6, but lacks unit tests and carries outdated dependencies (`moment`, `angular-ng-autocomplete`, `angular-device-information`, `@awesome-cordova-plugins/screen-orientation`) as well as mismatched dev tooling (`eslint` v7, `@angular-eslint` v14, Karma/Jasmine).

## Decision
We will execute a 3-stage modernization before building new features:
1. **Stage 1 (Test Harness):** Remove Karma/Jasmine packages and configure **Vitest** (`@analogjs/vitest-angular`) for fast, headless unit testing. Write characterization tests for existing services and pages first.
2. **Stage 2 (Library Removal):** Replace `moment`, `angular-ng-autocomplete`, `angular-device-information`, and `@awesome-cordova-plugins/screen-orientation` with native Web APIs, Ionic components, and official Capacitor plugins while keeping unit tests green.
3. **Stage 3 (Incremental Upgrades):** Align `@angular-eslint` and TypeScript tooling, then upgrade Angular, Ionic (`@ionic/angular`), and Capacitor incrementally using `ng update`.

## Consequences
- **Positive:** Eliminates abandoned third-party wrappers, shrinks bundle size, and gives GitHub Copilot a sub-second test verification loop.
- **Trade-offs:** Requires mocking Firebase v9 and Capacitor plugins during initial characterization test creation.
- **Rules for AI Agents:** Do not introduce new third-party UI or date libraries; follow the replacement targets in `.github/copilot-instructions.md`.
