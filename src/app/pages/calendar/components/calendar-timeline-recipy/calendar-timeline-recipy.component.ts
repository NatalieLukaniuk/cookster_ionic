import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RecipyForCalendar_Reworked } from 'src/app/models/calendar.models';

@Component({
  selector: 'app-calendar-timeline-recipy',
  templateUrl: './calendar-timeline-recipy.component.html',
  styleUrls: ['./calendar-timeline-recipy.component.scss'],
})
export class CalendarTimelineRecipyComponent {
  @Input() recipy: RecipyForCalendar_Reworked | undefined;
  @Output() recipyClicked = new EventEmitter<RecipyForCalendar_Reworked>();

  onRecipyClicked(): void {
    if (this.recipy) {
      this.recipyClicked.emit(this.recipy);
    }
  }
}
