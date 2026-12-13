/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [angular()],
  resolve: {
    alias: {
      src: fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
    include: [
      'src/app/app.component.spec.ts',
      'src/app/services/comparison.spec.ts',
      'src/app/shared/constants.spec.ts',
      'src/app/services/utils.spec.ts',
      'src/app/services/filter-helper.utils.spec.ts',
      'src/app/filters/services/filters.service.spec.ts',
      'src/app/services/layout.service.spec.ts',
      'src/app/services/ui.service.spec.ts',
      'src/app/pages/calendar/calendar.utils.spec.ts',
      'src/app/pages/calendar/calendar-reworked.service.spec.ts',
      'src/app/pages/calendar/calendar.service.spec.ts',
      'src/app/pages/recipies/utils/recipy.utils.spec.ts',
      'src/app/shared/pipes/last-prepared-date.pipe.spec.ts',
      'src/app/shared/pipes/normalize-displayed-amount.pipe.spec.ts',
      'src/app/shared/pipes/normalize-time.pipe.spec.ts',
      'src/app/services/auth-api.service.spec.ts',
      'src/app/services/products-api.service.spec.ts',
      'src/app/services/recipies-api.service.spec.ts',
      'src/app/comments/comments-api.service.spec.ts',
      'src/app/services/products.service.spec.ts',
      'src/app/services/data-mapping.service.spec.ts',
      'src/app/services/auth.service.spec.ts',
      'src/app/services/recipies.service.spec.ts',
      'src/app/services/user-data.service.spec.ts',
      'src/app/services/user.service.spec.ts',
      'src/app/comments/comments.service.spec.ts',
      'src/app/services/dialogs.service.spec.ts',
      'src/app/services/save-as-pdf.service.spec.ts',
      'src/app/services/shopping-list.service.spec.ts',
      'src/app/pages/admin/services/table.service.spec.ts',
      'src/app/pages/admin/services/admin.service.spec.ts',
      'src/app/shared/pipes/convert-to-selected-unit.pipe.spec.ts',
      'src/app/comments/comment/comment.component.spec.ts',
      'src/app/shared/components/image/image.component.spec.ts',
      'src/app/shared/components/loading-overlay/loading-overlay.component.spec.ts',
      'src/app/pages/calendar/components/calendar-timeline-recipy/calendar-timeline-recipy.component.spec.ts',
      'src/app/shared/components/dialogs/input-dialog/input-dialog.component.spec.ts',
      'src/app/shared/components/dialogs/controller-input-dialog/controller-input-dialog.component.spec.ts',
      'src/app/shared/components/dialogs/controller-list-select-dialog/controller-list-select-dialog.component.spec.ts',
      'src/app/shared/components/recipy-constructor/add-step/add-step.component.spec.ts',
      'src/app/shared/components/input-with-autocomplete/input-with-autocomplete.component.spec.ts',
      'src/app/shared/components/product-autocomplete/product-autocomplete.component.spec.ts',
      'src/app/shared/components/multiple-dates-picker-modal/multiple-dates-picker-modal.component.spec.ts',
      'src/app/shared/components/recipy-constructor/add-group-modal/add-group-modal.component.spec.ts',
      // Remaining spec 011 component suite is enabled as the component is completed.
    ],
    pool: 'forks',
    clearMocks: true,
    restoreMocks: true,
    mockReset: true,
    server: {
      deps: {
        inline: ['moment'],
      },
    },
  },
});
