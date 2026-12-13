import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FiltersService } from '../../services/filters.service';
import { createFiltersServiceMock } from 'src/testing/mocks';
import { CollectionSelectorComponent } from './collection-selector.component';

describe('CollectionSelectorComponent', () => {
  let fixture: ComponentFixture<CollectionSelectorComponent>;
  let component: CollectionSelectorComponent;
  let filters: ReturnType<typeof createFiltersServiceMock>;

  beforeEach(async () => {
    filters = createFiltersServiceMock();
    await TestBed.configureTestingModule({
      declarations: [CollectionSelectorComponent],
      imports: [CommonModule],
      providers: [{ provide: FiltersService, useValue: filters }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(CollectionSelectorComponent);
    component = fixture.componentInstance;
  });

  it('renders no chips when the collection input is null', () => {
    fixture.componentRef.setInput('userCollections', null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('ion-chip')).toHaveLength(0);
  });

  it('marks every duplicate occurrence as checked from filter state', () => {
    filters.currentFilters.set({
      ...filters.currentFilters(),
      collectionsToInclude: ['Saved', 'Saved'],
    });
    fixture.componentRef.setInput('userCollections', ['Saved', 'Saved']);
    fixture.detectChanges();

    const chips = Array.from<HTMLElement & { color?: string }>(fixture.nativeElement.querySelectorAll('ion-chip'));
    expect(chips.map(chip => chip.color)).toEqual(['primary', 'primary']);
    expect(chips.map(chip => chip.getAttribute('aria-pressed'))).toEqual(['true', 'true']);
  });

  it('uses an unchecked semantic state for collections outside the active filters', () => {
    fixture.componentRef.setInput('userCollections', ['New']);
    fixture.detectChanges();

    const chip = fixture.nativeElement.querySelector('ion-chip') as HTMLElement & { color?: string };
    expect(chip.color).toBe('secondary');
    expect(chip.getAttribute('aria-pressed')).toBe('false');
    expect(chip.getAttribute('aria-label')).toBe('New');
  });

  it.each(['Saved', '', 'unknown-collection'])('delegates %j exactly once when clicked', collection => {
    fixture.componentRef.setInput('userCollections', [collection]);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('ion-chip') as HTMLElement).click();

    expect(filters.toggleCollectionToShow).toHaveBeenCalledOnce();
    expect(filters.toggleCollectionToShow).toHaveBeenCalledWith(collection);
  });

  it('delegates selected and unselected collections through the same service method', () => {
    filters.currentFilters.update(current => ({
      ...current,
      collectionsToInclude: ['Selected'],
    }));

    component.onCollectionCheck('Selected');
    component.onCollectionCheck('Unselected');

    expect(filters.toggleCollectionToShow.mock.calls).toEqual([
      ['Selected'],
      ['Unselected'],
    ]);
  });
});
