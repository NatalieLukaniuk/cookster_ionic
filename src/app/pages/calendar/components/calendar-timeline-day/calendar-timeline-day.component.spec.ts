import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  ActionSheetController: class ActionSheetController {},
  IonModal: class IonModal {},
  ModalController: class ModalController {},
}));

import { ActionSheetController, ModalController } from '@ionic/angular';
import {
  createActionSheetControllerMock,
  createCalendarCommentFixture,
  createCalendarItemFixture,
  createDialogsServiceMock,
  createModalControllerMock,
  createTimelineDomFixture,
  createUserDataServiceMock,
  freezeClockAt,
} from 'src/testing/mocks';
import { DialogsService } from 'src/app/services/dialogs.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { CalendarTimelineDayComponent } from './calendar-timeline-day.component';

describe('CalendarTimelineDayComponent', () => {
  let fixture: ComponentFixture<CalendarTimelineDayComponent>;
  let modal: ReturnType<typeof createModalControllerMock>;
  let actionSheet: ReturnType<typeof createActionSheetControllerMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let dialogs: ReturnType<typeof createDialogsServiceMock>;
  let dom: ReturnType<typeof createTimelineDomFixture>;

  beforeEach(() => {
    modal = createModalControllerMock();
    actionSheet = createActionSheetControllerMock();
    userData = createUserDataServiceMock();
    dialogs = createDialogsServiceMock();
    dom = createTimelineDomFixture();
    TestBed.configureTestingModule({
      declarations: [CalendarTimelineDayComponent],
      providers: [
        { provide: ModalController, useValue: modal },
        { provide: ActionSheetController, useValue: actionSheet },
        { provide: UserDataService, useValue: userData },
        { provide: DialogsService, useValue: dialogs },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    });
    fixture = TestBed.createComponent(CalendarTimelineDayComponent);
    vi.useFakeTimers();
  });

  afterEach(() => {
    fixture.destroy();
    dom.cleanup();
    vi.useRealTimers();
  });

  it('scrolls to the selected day and to the current hour for today', () => {
    const target = dom.addElement('scale-item-6');
    const releaseClock = freezeClockAt('2026-03-01T10:25:00.000Z');
    try {
      fixture.componentInstance.selectedDay = '2026-03-02';
      fixture.componentInstance.processSelectedDayVisuals();
      expect(target.scrollIntoView).toHaveBeenCalledWith({ block: 'start', inline: 'nearest' });

      const currentHour = dom.addElement('scale-item-10');
      const nowLine = dom.addElement('scale-grid-item-10');
      fixture.componentInstance.selectedDay = '2026-03-01';
      fixture.componentInstance.processSelectedDayVisuals();
      expect(currentHour.scrollIntoView).toHaveBeenCalled();
      expect(nowLine.element.classList.contains('point-now')).toBe(true);
    } finally {
      releaseClock();
    }
  });

  it('calculates timeline placement, day-spanning height, and comment appearance', () => {
    const selectedDay = new Date('2026-03-01T00:00:00.000Z').toISOString();
    const overnight = createCalendarItemFixture({
      endTime: new Date('2026-03-02T01:00:00.000Z'),
      prepStart: new Date('2026-02-28T23:00:00.000Z'),
    });
    fixture.componentInstance.selectedDay = selectedDay;

    expect(fixture.componentInstance.getRecipyHeight(overnight)).toBe(720);
    expect(fixture.componentInstance.getRecipyTopMargin(overnight)).toBe(0);
    const reminder = createCalendarCommentFixture({ date: new Date('2026-03-01T08:00:00.000Z'), isReminder: true });
    const note = createCalendarCommentFixture({ date: new Date('2026-03-01T08:00:00.000Z') });
    expect(fixture.componentInstance.getCommentTopMargin(reminder)).toBe(240);
    expect(fixture.componentInstance.getCommentTopMargin(note)).toBe(200);
    expect(fixture.componentInstance.getCommentBackground(reminder)).toBe('#FCD786');
    expect(fixture.componentInstance.getCommentBackground(note)).toBe('var(--ion-color-light)');
  });

  it('retains the current same-day duration and midnight clamping calculations', () => {
    fixture.componentInstance.selectedDay = '2026-03-01';
    const sameDay = createCalendarItemFixture({
      endTime: new Date(2026, 2, 1, 10),
      prepStart: new Date(2026, 2, 1, 9),
      steps: [{ description: 'Cook', timeActive: 10, timePassive: 20 }],
    });
    expect(fixture.componentInstance.getRecipyTopMargin(sameDay)).toBe(285);
    expect(fixture.componentInstance.getRecipyHeight(sameDay)).toBe(15);

    const endsAfterMidnight = createCalendarItemFixture({
      endTime: new Date(2026, 2, 2, 0, 30),
      steps: [{ description: 'Prepare', timeActive: 60, timePassive: 0 }],
    });
    expect(fixture.componentInstance.getRecipyTopMargin(endsAfterMidnight)).toBe(0);
    expect(fixture.componentInstance.getRecipyHeight(endsAfterMidnight)).toBe(30);
  });

  it('opens the edit modal and updates only on confirm', async () => {
    const original = createCalendarItemFixture();
    const updated = createCalendarItemFixture({ name: 'Updated' });
    modal.overlay.setDismissResult('confirm', updated);

    await fixture.componentInstance.onEditRecipy(original);
    expect(modal.create).toHaveBeenCalled();
    expect(modal.overlay.present).toHaveBeenCalled();
    expect(userData.updateRecipyInCalendar).toHaveBeenCalledWith(original, updated);

    modal.overlay.setDismissResult('cancel', updated);
    await fixture.componentInstance.onEditRecipy(original);
    expect(userData.updateRecipyInCalendar).toHaveBeenCalledTimes(1);
  });

  it('offers comment deletion and invokes the current confirmation flow', async () => {
    const comment = createCalendarCommentFixture();
    actionSheet.overlay.setDismissResult('cancel', { action: 'cancel' });
    await fixture.componentInstance.onCommentClicked(comment);
    expect(actionSheet.create).toHaveBeenCalled();
    expect(actionSheet.overlay.present).toHaveBeenCalled();
    expect(userData.removeCommentFromCalendar).not.toHaveBeenCalled();

    actionSheet.overlay.setDismissResult('destructive', { action: 'delete' });
    await fixture.componentInstance.onCommentClicked(comment);
    await Promise.resolve();
    expect(dialogs.openConfirmationDialog).toHaveBeenCalledWith('Видалити коментар?', 'ця дія незворотна');
    expect(userData.removeCommentFromCalendar).toHaveBeenCalledWith(comment);
  });

  it('removes previously drawn now indicators before drawing the current one', () => {
    const oldLine = dom.addElement('scale-grid-item-9');
    oldLine.element.classList.add('point-now');
    const currentLine = dom.addElement('scale-grid-item-10');
    const releaseClock = freezeClockAt('2026-03-01T10:25:00.000Z');
    try {
      fixture.componentInstance.removeNowLine();
      fixture.componentInstance.drawNowLine();
      expect(oldLine.element.classList.contains('point-now')).toBe(false);
      expect(currentLine.element.classList.contains('point-now')).toBe(true);
    } finally {
      releaseClock();
    }
  });
});
