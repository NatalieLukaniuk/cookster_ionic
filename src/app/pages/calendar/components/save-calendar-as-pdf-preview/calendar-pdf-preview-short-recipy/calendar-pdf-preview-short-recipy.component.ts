import { Component, Input } from '@angular/core';
import { RecipyForCalendar_Reworked } from 'src/app/models/calendar.models';

@Component({
  selector: 'app-calendar-pdf-preview-short-recipy',
  templateUrl: './calendar-pdf-preview-short-recipy.component.html',
  styleUrls: ['./calendar-pdf-preview-short-recipy.component.scss'],
})
export class CalendarPdfPreviewShortRecipyComponent {
  @Input() recipy?: RecipyForCalendar_Reworked;

  readonly Math = Math;
}
