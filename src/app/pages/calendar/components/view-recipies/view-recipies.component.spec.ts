import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  ActionSheetController: class ActionSheetController {},
  ModalController: class ModalController {},
  ToastController: class ToastController {},
}));

import { CalendarService } from '../../calendar.service';
import { RecipyForCalendar_Reworked } from 'src/app/models/calendar.models';
import { DialogsService } from 'src/app/services/dialogs.service';
import { UserDataService } from 'src/app/services/user-data.service';
import {
  createCalendarItemFixture,
  createCalendarServiceMock,
  createDialogsServiceMock,
  createUserDataServiceMock,
} from 'src/testing/mocks';
import { ViewRecipiesComponent } from './view-recipies.component';

describe('ViewRecipiesComponent', () => {
  let component: ViewRecipiesComponent;
  let fixture: ComponentFixture<ViewRecipiesComponent>;
  let calendarService: ReturnType<typeof createCalendarServiceMock>;
  let userDataService: ReturnType<typeof createUserDataServiceMock>;
  let dialogsService: ReturnType<typeof createDialogsServiceMock>;

  beforeEach(async () => {
    calendarService = createCalendarServiceMock();
    userDataService = createUserDataServiceMock();
    dialogsService = createDialogsServiceMock();

    await TestBed.configureTestingModule({
      declarations: [ViewRecipiesComponent],
      providers: [
        { provide: CalendarService, useValue: calendarService },
        { provide: UserDataService, useValue: userDataService },
        { provide: DialogsService, useValue: dialogsService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(ViewRecipiesComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(ViewRecipiesComponent);
    component = fixture.componentInstance;
  });

  it('selects the most recently opened recipe and updates portions', () => {
    const first = createCalendarItemFixture({ id: 'first' });
    const second = createCalendarItemFixture({ id: 'second' });
    calendarService.setOpenedRecipies([first, second]);
    fixture.detectChanges();

    expect(component.displayRecipyIndex()).toBe(1);
    expect(component.$openedRecipy()).toEqual(second);

    const portionsChanged = { portions: 3, amountPerPortion: 250 };
    component.onPortionsChanged(portionsChanged, second);

    expect(userDataService.updateRecipyInCalendar).toHaveBeenCalledWith(
      second,
      { ...second, ...portionsChanged },
    );
  });

  it('uses the selected segment index and returns undefined for an empty selection', () => {
    fixture.detectChanges();
    expect(component.displayRecipyIndex()).toBe(-1);
    expect(component.$openedRecipy()).toBeUndefined();

    component.onSelectedRecipyChanged({ detail: { value: '2' } });
    expect(component.displayRecipyIndex()).toBe(2);
  });

  it('closes the selected recipe only after confirmation', async () => {
    const recipy: RecipyForCalendar_Reworked = createCalendarItemFixture();
    calendarService.setOpenedRecipies([recipy]);
    fixture.detectChanges();

    component.onSegmentBtnClicked(0);
    await Promise.resolve();
    expect(dialogsService.openConfirmationDialog).toHaveBeenCalledWith('Закрити вкладку?', '');
    expect(calendarService.closeRecipy).toHaveBeenCalledWith(0);
    expect(component.displayRecipyIndex()).toBe(0);
  });

  it('keeps the selected recipe open when the dialog is cancelled', async () => {
    dialogsService.setConfirmationResult(false);
    calendarService.setOpenedRecipies([createCalendarItemFixture()]);
    fixture.detectChanges();

    component.onSegmentBtnClicked(0);
    await Promise.resolve();

    expect(calendarService.closeRecipy).not.toHaveBeenCalled();
  });
});
