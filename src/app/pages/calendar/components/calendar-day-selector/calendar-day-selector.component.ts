import { Component } from '@angular/core';
import { CalendarReworkedService } from '../../calendar-reworked.service';

@Component({
  selector: 'app-calendar-day-selector',
  templateUrl: './calendar-day-selector.component.html',
  styleUrls: ['./calendar-day-selector.component.scss'],
})
export class CalendarDaySelectorComponent {
  
  constructor(private calendarService: CalendarReworkedService) { }

  $currentDay = this.calendarService.getCurrentDay;
  goPreviousDay() {
    const current = this.$currentDay();
    if (!current || !current.isValid()) return;
    const updated = current.clone().subtract(1, 'day');
    this.calendarService.setCurrentDay(updated);
  }
  goNextDay() {
    const current = this.$currentDay();
    if (!current || !current.isValid()) return;
    const updated = current.clone().add(1, 'day');
    this.calendarService.setCurrentDay(updated);
  }
}
