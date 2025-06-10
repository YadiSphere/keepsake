import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventInput, Calendar } from '@fullcalendar/core';

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, FullCalendarModule, FormsModule],
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.scss']
})
export class CalendarComponent implements OnInit, AfterViewInit {
  @ViewChild('calendar') calendarComponent!: ElementRef;
  
  calendarOptions: CalendarOptions | undefined;
  selectedDate: string | null = null;
  entryText: string = '';
  selectedImage: File | null = null;
  
  events: EventInput[] = [
    { title: 'Event Now', start: new Date() }
  ];

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  async ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const { default: dayGridPlugin } = await import('@fullcalendar/daygrid');

      this.calendarOptions = {
        plugins: [dayGridPlugin],
        initialView: 'dayGridMonth',
        events: this.events,
        headerToolbar: {
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth'
        },
        locale: 'de',
        height: 'auto',
        // Handle event clicks
        eventClick: (info) => {
          console.log("Event clicked:", info.event.title);
        },
        // Add custom CSS class to make dates clickable
        dayCellClassNames: 'clickable-date'
      };
    }
  }

  ngAfterViewInit() {
    // Add click listeners to calendar dates after view is initialized
    setTimeout(() => {
      this.addDateClickListeners();
    }, 500);
  }

  private addDateClickListeners() {
    const calendarElement = document.querySelector('full-calendar');
    if (calendarElement) {
      // Add event delegation for date clicks
      calendarElement.addEventListener('click', (event: Event) => {
        const target = event.target as HTMLElement;
        
        // Check if clicked element is a date cell
        const dateCell = target.closest('.fc-daygrid-day[data-date]') as HTMLElement;
        if (dateCell) {
          const dateStr = dateCell.getAttribute('data-date');
          if (dateStr) {
            this.handleDateClick(dateStr);
          }
        }
      });
    }
  }

  handleDateClick(dateStr: string) {
    console.log("Date clicked:", dateStr);
    this.selectedDate = dateStr;
  }

  // Handle image file selection
  onImageSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedImage = file;
      console.log('Image selected:', file.name);
    }
  }

  // Save new entry
  saveEntry() {
    if (this.selectedDate && this.entryText.trim()) {
      // Create new event with the entry text
      this.addEvent(this.entryText, this.selectedDate);
      
      // Handle image if selected
      if (this.selectedImage) {
        // Here you would typically upload the image to your backend
        console.log('Image to upload:', this.selectedImage.name);
        // Example: this.uploadImage(this.selectedImage, this.selectedDate);
      }
      
      // Reset form
      this.resetForm();
      
      console.log('Entry saved for date:', this.selectedDate);
    } else {
      console.warn('Please fill in the text field');
    }
  }

  // Method to add new events
  addEvent(title: string, date: string) {
    const newEvent = {
      title: title,
      start: date
    };
    
    this.events.push(newEvent);
    
    // Update calendar options to reflect new events
    if (this.calendarOptions) {
      this.calendarOptions = {
        ...this.calendarOptions,
        events: [...this.events]
      };
    }
  }

  // Reset form fields
  private resetForm() {
    this.selectedDate = null;
    this.entryText = '';
    this.selectedImage = null;
  }
}