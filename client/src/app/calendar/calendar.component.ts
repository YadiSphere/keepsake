import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventInput } from '@fullcalendar/core';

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
  viewingEntry: any = null; // For viewing existing entries
  
  events: EventInput[] = [
    { title: 'Event Now', start: new Date() }
  ];

  // Store entries with images
  entries: { [key: string]: { text: string, image?: string, imageFile?: File } } = {};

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
          const clickedDate = info.event.startStr.split('T')[0]; // Get date part only
          this.viewEntry(clickedDate);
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
    
    // Check if there's already an entry for this date
    if (this.entries[dateStr]) {
      this.viewEntry(dateStr);
    } else {
      // Show form for new entry
      this.selectedDate = dateStr;
      this.viewingEntry = null;
    }
  }

  viewEntry(dateStr: string) {
    const entry = this.entries[dateStr];
    if (entry) {
      this.viewingEntry = {
        date: dateStr,
        text: entry.text,
        image: entry.image
      };
      this.selectedDate = null; // Hide the form
    }
  }

  closeEntryView() {
    this.viewingEntry = null;
  }

  editEntry(dateStr: string) {
    const entry = this.entries[dateStr];
    if (entry) {
      this.selectedDate = dateStr;
      this.entryText = entry.text;
      this.selectedImage = entry.imageFile || null;
      this.viewingEntry = null;
    }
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
      let imageDataUrl = '';
      
      // Convert image to base64 for storage
      if (this.selectedImage) {
        const reader = new FileReader();
        reader.onload = (e) => {
          imageDataUrl = e.target?.result as string;
          this.saveEntryWithImage(imageDataUrl);
        };
        reader.readAsDataURL(this.selectedImage);
      } else {
        this.saveEntryWithImage('');
      }
    } else {
      console.warn('Please fill in the text field');
    }
  }

  private saveEntryWithImage(imageDataUrl: string) {
    if (!this.selectedDate) return;

    // Store entry with image
    this.entries[this.selectedDate] = {
      text: this.entryText,
      image: imageDataUrl,
      imageFile: this.selectedImage || undefined
    };

    // Update or add event
    const existingEventIndex = this.events.findIndex(event => 
      event.start?.toString().split('T')[0] === this.selectedDate
    );

    if (existingEventIndex >= 0) {
      // Update existing event
      this.events[existingEventIndex] = {
        title: this.entryText,
        start: this.selectedDate
      };
    } else {
      // Add new event
      this.events.push({
        title: this.entryText,
        start: this.selectedDate
      });
    }
    
    // Update calendar options to reflect changes
    if (this.calendarOptions) {
      this.calendarOptions = {
        ...this.calendarOptions,
        events: [...this.events]
      };
    }
    
    // Reset form
    this.resetForm();
    
    console.log('Entry saved for date:', this.selectedDate);
  }

  // Method to add new events (legacy method - kept for compatibility)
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

  // Delete entry
  deleteEntry(dateStr: string) {
    if (confirm('Möchten Sie diesen Eintrag wirklich löschen?')) {
      // Remove from entries
      delete this.entries[dateStr];
      
      // Remove from events
      this.events = this.events.filter(event => 
        event.start?.toString().split('T')[0] !== dateStr
      );
      
      // Update calendar
      if (this.calendarOptions) {
        this.calendarOptions = {
          ...this.calendarOptions,
          events: [...this.events]
        };
      }
      
      this.viewingEntry = null;
    }
  }
}