import { Component } from '@angular/core';
import { CalendarEvent, CalendarView } from 'angular-calendar';
import { addDays } from 'date-fns';
import { NgIf, NgFor, DatePipe, CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CalendarMonthViewComponent, CalendarModule} from 'angular-calendar';

@Component({
  selector: 'app-calendar',
  standalone: true,
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.css', 
  imports: [CommonModule,
  NgIf,
  NgFor,
  DatePipe,
  FormsModule,
CalendarModule,
CalendarMonthViewComponent
]
})
export class CalendarComponent {
  view: CalendarView = CalendarView.Month;
  viewDate: Date = new Date();
  CalendarView = CalendarView;

  events: CalendarEvent[] = [
    {
      start: addDays(new Date(), 1),
      title: 'Test-Eintrag mit Hover',
      allDay: true,
      meta: {
        imageUrl: 'https://via.placeholder.com/100'
      }
    }
  ];

  hoveredEvent: CalendarEvent | null = null;
}
