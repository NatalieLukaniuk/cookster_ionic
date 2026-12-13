import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  IonModal: class IonModal {},
}));

import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IonModal } from '@ionic/angular';
import { createDateSelectionFixture, createIonModalMock, emitIonicEvent, setViewport } from 'src/testing/mocks';
import { MultipleDatesPickerModalComponent } from './multiple-dates-picker-modal.component';

describe('MultipleDatesPickerModalComponent', () => {
  let fixture: ComponentFixture<MultipleDatesPickerModalComponent>;
  let component: MultipleDatesPickerModalComponent;
  let modal: ReturnType<typeof createIonModalMock<string[]>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MultipleDatesPickerModalComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(MultipleDatesPickerModalComponent);
    component = fixture.componentInstance;
    modal = createIonModalMock<string[]>();
    fixture.detectChanges();
    component.modal = modal as unknown as IonModal;
  });

  it('creates a local Ionic date modal with header, content, and multiple selection', () => {
    expect(component).toBeTruthy();
    expect(component.selectedDates).toEqual([]);
    expect(fixture.nativeElement.querySelector('ion-modal')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ion-button')).toBeTruthy();
  });

  it('adds and removes dates in Ionic event order while deduplicating repeated dates', () => {
    component.selectedDateChanged(emitIonicEvent('ionChange', {
      value: createDateSelectionFixture('2026-01-03', '2026-01-01', '2026-01-03'),
    }));
    expect(component.selectedDates).toEqual(['2026-01-03', '2026-01-01']);

    component.selectedDateChanged(emitIonicEvent('ionChange', { value: ['2026-01-01'] }));
    expect(component.selectedDates).toEqual(['2026-01-01']);
  });

  it('supports a single date, clears selection for empty events, and ignores invalid details', () => {
    component.selectedDateChanged(emitIonicEvent('ionChange', { value: '2026-02-04' }));
    expect(component.selectedDates).toEqual(['2026-02-04']);

    component.selectedDateChanged(emitIonicEvent('ionChange', { value: null }));
    expect(component.selectedDates).toEqual([]);

    component.selectedDateChanged(emitIonicEvent('ionChange', { value: 42 }));
    expect(component.selectedDates).toEqual([]);

    component.selectedDateChanged(emitIonicEvent('ionChange', { value: ['not-a-date', '2026-99-99'] }));
    expect(component.selectedDates).toEqual([]);
  });

  it('cancels with null data and the cancel role, then resets local selection', () => {
    component.selectedDates = ['2026-04-01'];

    component.cancel();

    expect(modal.dismiss).toHaveBeenCalledWith(null, 'cancel');
    expect(component.selectedDates).toEqual([]);
  });

  it('confirms a cloned ordered date payload with the confirm role', () => {
    const selected = createDateSelectionFixture('2026-05-03', '2026-05-01');
    component.selectedDates = selected;

    component.confirm();

    expect(modal.dismiss).toHaveBeenCalledOnce();
    const [payload, role] = modal.dismiss.mock.calls[0];
    expect(payload).toEqual(selected);
    expect(payload).not.toBe(selected);
    expect(role).toBe('confirm');
  });

  it('emits a clone only for confirm dismissal data and ignores cancel/invalid data', () => {
    const emitted = vi.fn<(dates: string[]) => void>();
    component.datesSelected.subscribe(emitted);
    const data = createDateSelectionFixture('2026-06-02', '2026-06-01');

    component.onWillDismiss(emitIonicEvent('willDismiss', { role: 'confirm', data }));

    expect(emitted).toHaveBeenCalledOnce();
    expect(emitted).toHaveBeenCalledWith(data);
    const output = emitted.mock.calls[0][0];
    expect(output).not.toBe(data);

    component.selectedDates = ['2026-06-03'];
    component.onWillDismiss(emitIonicEvent('willDismiss', { role: 'cancel', data: undefined }));
    component.onWillDismiss(emitIonicEvent('willDismiss', { role: 'confirm', data: undefined }));
    component.onWillDismiss(emitIonicEvent('willDismiss', { role: 'confirm', data: ['bad'] }));

    expect(emitted).toHaveBeenCalledTimes(2);
    expect(emitted.mock.calls[1][0]).toEqual([]);
    expect(component.selectedDates).toEqual([]);
  });

  it('preserves modal state callbacks for long date lists in a narrow short viewport', () => {
    setViewport(280, 320);
    const dates = createDateSelectionFixture(...Array.from({ length: 45 }, (_, index) =>
      `2026-${String(Math.floor(index / 28) + 1).padStart(2, '0')}-${String(index % 28 + 1).padStart(2, '0')}`,
    ));

    component.selectedDateChanged(emitIonicEvent('ionChange', { value: dates }));
    component.confirm();

    expect(component.selectedDates).toEqual(dates);
    expect(modal.dismiss.mock.calls[0][0]).toHaveLength(45);
  });
});
