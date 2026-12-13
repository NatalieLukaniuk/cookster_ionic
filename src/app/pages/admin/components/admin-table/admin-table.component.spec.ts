/* tslint:disable:no-unused-variable */
import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createAdminTableRowFixture,
  createAdminTableLegendFixture,
} from 'src/testing/mocks';
import { AdminTableComponent } from './admin-table.component';

describe('AdminTableComponent', () => {
  let component: AdminTableComponent;
  let fixture: ComponentFixture<AdminTableComponent>;

  const rows = () => [
    createAdminTableRowFixture('Name', 'Amount', 'Action'),
    createAdminTableRowFixture('Beta', 2, { title: 'Open', action: vi.fn() }),
    createAdminTableRowFixture('Alpha', 10, { title: 'Edit', action: vi.fn() }),
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AdminTableComponent],
      imports: [CommonModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminTableComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('data', rows());
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('rebuilds legend and displayed rows when the input changes', () => {
    const nextRows = [
      createAdminTableRowFixture('Replacement', 'Value'),
      createAdminTableRowFixture('Cached', 4),
    ];

    fixture.componentRef.setInput('data', nextRows);
    fixture.detectChanges();

    expect(component.legendItems).toEqual([
      createAdminTableLegendFixture({ name: 'Replacement' }),
      createAdminTableLegendFixture({ name: 'Value' }),
    ]);
    expect(component.dataToDisplay).toBe(nextRows);
  });

  it('keeps empty input displayable with no legend or rows', () => {
    fixture.componentRef.setInput('data', []);
    fixture.detectChanges();

    expect(component.legendItems).toEqual([]);
    expect(component.dataToDisplay).toEqual([]);
    expect(fixture.nativeElement.querySelectorAll('tr')).toHaveLength(0);
  });

  it('toggles a legend item and exposes the column subset in the rendered table', () => {
    const legend = component.legendItems[1];

    component.onLegendClick(legend);
    fixture.detectChanges();

    expect(legend.active).toBe(false);
    expect(fixture.nativeElement.querySelectorAll('ion-chip')).toHaveLength(3);
    const hiddenCells = fixture.nativeElement.querySelectorAll('.hidden');
    expect(hiddenCells.length).toBeGreaterThan(0);
    expect(Array.from(hiddenCells).some((cell: unknown) => (cell as HTMLElement).textContent?.trim() === 'Amount')).toBe(true);
  });

  it('starts a new sort ascending and toggles the same column stably', () => {
    component.sort(1);
    expect(component.sorting).toEqual({ sortByIndex: 1, direction: component.sortDirection.Up });
    expect(component.dataToDisplay.map(row => row[0])).toEqual(['Name', 'Beta', 'Alpha']);

    component.sort(1);
    expect(component.sorting).toEqual({ sortByIndex: 1, direction: component.sortDirection.Down });
    expect(component.dataToDisplay.map(row => row[0])).toEqual(['Name', 'Alpha', 'Beta']);

    component.sort(0);
    expect(component.sorting).toEqual({ sortByIndex: 0, direction: component.sortDirection.Up });
  });

  it('sorts invalid numeric values without dropping rows and keeps the header first', () => {
    const input = [
      createAdminTableRowFixture('Name', 'Amount'),
      createAdminTableRowFixture('Missing', undefined),
      createAdminTableRowFixture('Not number', 'bad'),
      createAdminTableRowFixture('Valid', 4),
    ];
    fixture.componentRef.setInput('data', input);
    fixture.detectChanges();

    component.sort(1);
    expect(component.dataToDisplay.map(row => row[0])).toEqual(['Name', 'Not number', 'Missing', 'Valid']);

    component.sort(1);
    expect(component.dataToDisplay.map(row => row[0])).toEqual(['Name', 'Valid', 'Not number', 'Missing']);
  });

  it('distinguishes action and regular cells', () => {
    const action = { title: 'Open', action: vi.fn() };

    expect(component.isActionItem(action)).toBe(true);
    expect(component.isActionItem({ title: 'Open' })).toBe(false);
    expect(component.isActionItem({ action: vi.fn() })).toBe(false);
    expect(component.isActionItem('Open')).toBe(false);
    expect(component.isActionItem(null)).toBeNull();
  });

  it('renders action buttons only for action cells and dispatches their callbacks', () => {
    const action = component.dataToDisplay[1][2] as { title: string; action: ReturnType<typeof vi.fn> };
    const buttons = fixture.nativeElement.querySelectorAll('ion-button');

    expect(buttons).toHaveLength(2);
    buttons[0].click();

    expect(action.action).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('tbody')).toBeNull();
  });
});
