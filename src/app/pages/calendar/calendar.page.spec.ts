import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ModalController } from '@ionic/angular';
import { vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  IonModal: class IonModal {},
  ModalController: class ModalController {},
}));

import {
  createCalendarCommentFixture,
  createCalendarItemFixture,
  createCalendarDatabaseItemFixture,
  createModalControllerMock,
  createOverlayMock,
  createRecipeFixture,
  createRecipiesServiceMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { CalendarReworkedService } from './calendar-reworked.service';
import { newDateIgnoreimezone } from './calendar.utils';
import { AddCommentToCalendarModalComponent } from './components/add-comment-to-calendar-modal/add-comment-to-calendar-modal.component';
import { AddRecipyToCalendarModalComponent } from './components/add-recipy-to-calendar-modal/add-recipy-to-calendar-modal.component';
import { SaveCalendarAsPdfPreviewComponent } from './components/save-calendar-as-pdf-preview/save-calendar-as-pdf-preview.component';
import { CalendarPage } from './calendar.page';

describe('CalendarPage', () => {
  const selectedDate = new Date('2026-03-10T12:30:00.000Z');
  const currentDay = {
    toDate: () => selectedDate,
    toString: () => selectedDate.toISOString(),
  };
  let modal: ReturnType<typeof createModalControllerMock>;
  let recipiesService: ReturnType<typeof createRecipiesServiceMock>;
  let userDataService: ReturnType<typeof createUserDataServiceMock>;
  let page: CalendarPage;

  beforeEach(async () => {
    modal = createModalControllerMock(createOverlayMock({ role: 'cancel' }));
    recipiesService = createRecipiesServiceMock();
    userDataService = createUserDataServiceMock();
    userDataService.setCurrentUser(createUserFixture({
      plannedRecipies: [],
      plannedComments: [],
    }));

    await TestBed.configureTestingModule({
      declarations: [CalendarPage],
      providers: [
        { provide: ModalController, useValue: modal },
        { provide: RecipiesService, useValue: recipiesService },
        { provide: UserDataService, useValue: userDataService },
        {
          provide: CalendarReworkedService,
          useValue: { getCurrentDay: () => currentDay },
        },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    page = TestBed.createComponent(CalendarPage).componentInstance;
  });

  it('routes each action-sheet action to the matching calendar flow', () => {
    const addRecipy = vi.spyOn(page, 'addRecipy').mockResolvedValue();
    const addComment = vi.spyOn(page, 'addComment').mockResolvedValue();
    const addReminder = vi.spyOn(page, 'addReminder').mockResolvedValue();

    page.onActionSelected({ detail: { data: { action: 'recipy' } } });
    page.onActionSelected({ detail: { data: { action: 'comment' } } });
    page.onActionSelected({ detail: { data: { action: 'reminder' } } });
    page.onActionSelected({ detail: { data: { action: 'unknown' } } });

    expect(addRecipy).toHaveBeenCalledOnce();
    expect(addComment).toHaveBeenCalledOnce();
    expect(addReminder).toHaveBeenCalledOnce();
  });

  it('saves a confirmed recipe modal payload and does not save cancellation', async () => {
    const entry = createCalendarItemFixture();
    modal.setDismissResult('confirm', entry);

    await page.addRecipy();

    expect(modal.create).toHaveBeenCalledWith({
      component: AddRecipyToCalendarModalComponent,
      componentProps: expect.objectContaining({
        isEditMode: true,
        selectedTime: expect.any(Function),
      }),
    });
    expect(modal.overlay.present).toHaveBeenCalledOnce();
    expect(userDataService.addRecipyToCalendar).toHaveBeenCalledWith(entry);

    userDataService.addRecipyToCalendar.mockClear();
    modal.setDismissResult('cancel', entry);
    await page.addRecipy();
    expect(userDataService.addRecipyToCalendar).not.toHaveBeenCalled();
  });

  it('saves confirmed comments and reminders with their distinct modal payloads', async () => {
    const commentPayload = { comment: 'Dinner', selectedDate, isReminder: false };
    modal.setDismissResult('confirm', commentPayload);

    await page.addComment();

    const commentOptions = modal.create.mock.calls[0]?.[0] as {
      component: unknown;
      componentProps: { selectedTime: unknown; initialSelectDate: string };
    };
    expect(commentOptions.component).toBe(AddCommentToCalendarModalComponent);
    expect(commentOptions.componentProps.selectedTime).toBe(currentDay);
    expect(commentOptions.componentProps.initialSelectDate)
      .toBe(newDateIgnoreimezone(currentDay.toString()).toISOString());
    expect(userDataService.addCommentToCalendar).toHaveBeenCalledWith('Dinner', selectedDate, false);

    userDataService.addCommentToCalendar.mockClear();
    const reminderPayload = { comment: 'Take medicine', selectedDate };
    modal.setDismissResult('confirm', reminderPayload);
    await page.addReminder();

    const reminderOptions = modal.create.mock.calls[1]?.[0] as {
      componentProps: { title: string; selectedTime: unknown };
    };
    expect(reminderOptions.componentProps).toEqual({
      title: 'Нагадування',
      selectedTime: currentDay,
    });
    expect(userDataService.addCommentToCalendar).toHaveBeenCalledWith(
      'Take medicine',
      selectedDate,
      true,
    );
  });

  it('exports selected days as a PDF preview of matching planned recipes and non-reminder comments', async () => {
    const recipe = createRecipeFixture({ id: 'planned-recipe' });
    recipiesService.setRecipies([recipe]);
    userDataService.setCurrentUser(createUserFixture({
      plannedRecipies: [
        createCalendarDatabaseItemFixture({
          recipyId: recipe.id,
          endTime: selectedDate,
        }),
        createCalendarDatabaseItemFixture({
          recipyId: recipe.id,
          endTime: new Date('2026-03-11T12:30:00.000Z'),
        }),
      ],
      plannedComments: [
        createCalendarCommentFixture({ comment: 'Plan note', date: selectedDate }),
        createCalendarCommentFixture({
          comment: 'Reminder omitted from export',
          date: selectedDate,
          isReminder: true,
        }),
      ],
    }));

    await page.exportToPDF([selectedDate.toISOString()]);

    expect(modal.create).toHaveBeenCalledWith({
      component: SaveCalendarAsPdfPreviewComponent,
      componentProps: {
        recipies: [expect.objectContaining({ id: recipe.id })],
        comments: [expect.objectContaining({ comment: 'Plan note' })],
      },
    });
    expect(modal.overlay.present).toHaveBeenCalledOnce();
  });
});
