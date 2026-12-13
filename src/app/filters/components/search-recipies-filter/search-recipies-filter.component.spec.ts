/* tslint:disable:no-unused-variable */
import type { IonSearchbar } from '@ionic/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FiltersService } from '../../services/filters.service';
import { createFiltersServiceMock } from 'src/testing/mocks';
import { SearchRecipiesFilterComponent } from './search-recipies-filter.component';

function searchEvent(value: string | null | undefined): CustomEvent<{ value: string | null | undefined }> {
  return new CustomEvent('ionInput', { detail: { value } });
}

describe('SearchRecipiesFilterComponent', () => {
  let component: SearchRecipiesFilterComponent;
  let filters: ReturnType<typeof createFiltersServiceMock>;

  beforeEach(() => {
    vi.useFakeTimers();
    filters = createFiltersServiceMock();
    component = new SearchRecipiesFilterComponent(filters as unknown as FiltersService);
  });

  afterEach(() => {
    component.ngOnDestroy();
    vi.useRealTimers();
  });

  it('initializes the displayed value from the current local filter state', () => {
    filters.currentFilters.update(current => ({ ...current, search: 'pasta' }));

    component.ngOnInit();

    expect(component.value).toBe('pasta');
    expect(component.sub.closed).toBe(false);
  });

  it('debounces rapid typing and emits only the latest query', () => {
    component.ngOnInit();

    component.onSearch(searchEvent('p'));
    vi.advanceTimersByTime(50);
    component.onSearch(searchEvent('pa'));
    vi.advanceTimersByTime(99);
    expect(filters.toggleSearch).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(filters.toggleSearch).toHaveBeenCalledOnce();
    expect(filters.toggleSearch).toHaveBeenCalledWith('pa');
    expect(filters.search()).toBe('pa');
  });

  it('debounces clear after a pending query and updates the filter to an empty string', () => {
    component.ngOnInit();
    component.onSearch(searchEvent('cake'));
    vi.advanceTimersByTime(50);

    component.clear();
    vi.advanceTimersByTime(99);
    expect(filters.toggleSearch).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(filters.toggleSearch).toHaveBeenCalledOnce();
    expect(filters.toggleSearch).toHaveBeenCalledWith('');
  });

  it.each(['', '   ', null, undefined])(
    'passes an empty, whitespace, or absent query through unchanged as %#',
    query => {
      component.ngOnInit();

      component.onSearch(searchEvent(query));
      vi.advanceTimersByTime(100);

      expect(filters.toggleSearch).toHaveBeenCalledOnce();
      expect(filters.toggleSearch).toHaveBeenCalledWith(query ?? '');
    },
  );

  it('clears the Ionic searchbar when the filter service requests it', () => {
    component.ngOnInit();
    const searchbar = { value: 'existing' };
    component.searchbar = searchbar as IonSearchbar;

    filters.clearSearch$.next();

    expect(searchbar.value).toBe('');
  });

  it('cancels pending debounced updates and all later input after teardown', () => {
    component.ngOnInit();
    component.onSearch(searchEvent('pending'));

    component.ngOnDestroy();
    vi.runOnlyPendingTimers();
    component.onSearch(searchEvent('after destroy'));
    vi.runOnlyPendingTimers();

    expect(component.sub.closed).toBe(true);
    expect(filters.toggleSearch).not.toHaveBeenCalled();
  });

  it('does not enqueue a clear on destroy when clearing is disabled', () => {
    component.isClearOnDestroy = false;
    component.ngOnInit();

    component.ngOnDestroy();
    vi.runOnlyPendingTimers();

    expect(filters.toggleSearch).not.toHaveBeenCalled();
  });
});
