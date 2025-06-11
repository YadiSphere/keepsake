import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID, OnInit, AfterViewInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventInput } from '@fullcalendar/core';
import { GalleryComponent, GalleryItem } from '../gallery/gallery.component';
import { CalendarDataService } from '../services/calendar-data.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, FullCalendarModule, FormsModule, GalleryComponent],
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.scss']
})
export class CalendarComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('calendar') calendarComponent!: ElementRef;
  
  calendarOptions: CalendarOptions | undefined;
  selectedDate: string | undefined = undefined;
  showGallery: boolean = false;
  
  // Service subscription
  private dataSubscription?: Subscription;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private calendarDataService: CalendarDataService
  ) {}

  async ngOnInit() {
    // Subscribe to data changes from service
    this.dataSubscription = this.calendarDataService.data$.subscribe(dataMap => {
      this.updateCalendarStyling();
    });
    
    if (isPlatformBrowser(this.platformId)) {
      const { default: dayGridPlugin } = await import('@fullcalendar/daygrid');

      this.calendarOptions = {
        plugins: [dayGridPlugin],
        initialView: 'dayGridMonth',
        events: [], // NO EVENTS AT ALL
        headerToolbar: {
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth'
        },
        locale: 'de',
        height: 'auto',
        dayCellClassNames: 'clickable-date',
        dayCellDidMount: this.styleDayCell.bind(this),
        datesSet: this.onDatesSet.bind(this) // Called when month changes
      };
    }
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.addDateClickListeners();
      this.updateCalendarStyling(); // Initial styling
    }, 500);
  }

  ngOnDestroy() {
    this.dataSubscription?.unsubscribe();
  }

  // Called when calendar view changes (month navigation)
  private onDatesSet() {
    setTimeout(() => {
      this.updateCalendarStyling();
    }, 100);
  }

  // Style individual day cells
  private styleDayCell(info: any) {
    const dateStr = info.date.toISOString().split('T')[0];
    const hasData = this.calendarDataService.hasDataForDate(dateStr);
    
    // Always clean first
    info.el.classList.remove('has-gallery-entry');
    info.el.removeAttribute('data-entry-count');
    
    if (hasData) {
      const items = this.calendarDataService.getGalleryData(dateStr);
      const validItems = items.filter(item => 
        (item.text && item.text.trim() !== '' && item.text.trim() !== 'Hier können Sie Ihren Text für diesen Kalendertag eingeben. Beschreiben Sie Ereignisse, Notizen oder wichtige Informationen.') || 
        (item.image && item.image !== '')
      );
      
      if (validItems.length > 0) {
        info.el.classList.add('has-gallery-entry');
        info.el.setAttribute('data-entry-count', validItems.length.toString());
      }
    }
  }

  // Update all day cell styling (called after data changes)
  private updateCalendarStyling() {
    setTimeout(() => {
      const allDayCells = document.querySelectorAll('.fc-daygrid-day[data-date]');
      
      allDayCells.forEach((dayCell: Element) => {
        const htmlElement = dayCell as HTMLElement;
        const dateStr = htmlElement.getAttribute('data-date');
        
        if (dateStr) {
          // Clean all styling first
          htmlElement.classList.remove('has-gallery-entry');
          htmlElement.removeAttribute('data-entry-count');
          
          // Check if this specific date has valid entries
          const hasData = this.calendarDataService.hasDataForDate(dateStr);
          
          if (hasData) {
            const items = this.calendarDataService.getGalleryData(dateStr);
            const validItems = items.filter(item => 
              (item.text && item.text.trim() !== '' && item.text.trim() !== 'Hier können Sie Ihren Text für diesen Kalendertag eingeben. Beschreiben Sie Ereignisse, Notizen oder wichtige Informationen.') || 
              (item.image && item.image !== '')
            );
            
            if (validItems.length > 0) {
              htmlElement.classList.add('has-gallery-entry');
              htmlElement.setAttribute('data-entry-count', validItems.length.toString());
            }
          }
        }
      });
      
      console.log('Calendar styling updated for all visible days');
    }, 50);
  }

  private addDateClickListeners() {
    const calendarElement = document.querySelector('full-calendar');
    if (calendarElement) {
      calendarElement.addEventListener('click', (event: Event) => {
        const target = event.target as HTMLElement;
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
    this.showGallery = true;
  }

  onDateSelected(date: string) {
    this.selectedDate = date;
    this.showGallery = true;
  }

  onGalleryItemsChanged(items: GalleryItem[]) {
    if (this.selectedDate) {
      // Save to service
      this.calendarDataService.updateGalleryData(this.selectedDate, items);
      
      // Force immediate visual update for this specific date
      setTimeout(() => {
        const dayCell = document.querySelector(`.fc-daygrid-day[data-date="${this.selectedDate}"]`) as HTMLElement;
        if (dayCell) {
          // Clean first
          dayCell.classList.remove('has-gallery-entry');
          dayCell.removeAttribute('data-entry-count');
          
          // Check if we have valid items
          const validItems = items.filter(item => 
            (item.text && item.text.trim() !== '' && item.text.trim() !== 'Hier können Sie Ihren Text für diesen Kalendertag eingeben. Beschreiben Sie Ereignisse, Notizen oder wichtige Informationen.') || 
            (item.image && item.image !== '')
          );
          
          if (validItems.length > 0) {
            dayCell.classList.add('has-gallery-entry');
            dayCell.setAttribute('data-entry-count', validItems.length.toString());
            console.log(`Marked ${this.selectedDate} with ${validItems.length} entries`);
          } else {
            console.log(`Removed marking from ${this.selectedDate} - no valid entries`);
          }
        }
      }, 10);
      
      console.log(`Gallery data saved for ${this.selectedDate}: ${items.length} total items`);
    }
  }

  getGalleryItemsForDate(date: string): GalleryItem[] {
    return this.calendarDataService.getGalleryData(date);
  }

  closeGallery() {
    this.showGallery = false;
    this.selectedDate = undefined;
  }

  hasGalleryItems(date: string): boolean {
    return this.calendarDataService.hasDataForDate(date);
  }

  // === DEBUG METHODS ===
  
  clearAllData() {
    if (confirm('Delete all gallery data?')) {
      localStorage.removeItem('calendarGalleryData');
      localStorage.removeItem('calendarCleaned');
      console.log('All data cleared');
      window.location.reload();
    }
  }

  debugCalendarState() {
    console.log('=== CALENDAR DEBUG ===');
    console.log('Service dates with data:', this.calendarDataService.getAllDatesWithData());
    
    const markedDays = document.querySelectorAll('.has-gallery-entry');
    console.log('Visually marked days:', Array.from(markedDays).map(el => 
      (el as HTMLElement).getAttribute('data-date')
    ));
    
    // Check each visible day
    const allDays = document.querySelectorAll('.fc-daygrid-day[data-date]');
    allDays.forEach(day => {
      const date = (day as HTMLElement).getAttribute('data-date');
      const hasData = this.calendarDataService.hasDataForDate(date!);
      const hasClass = day.classList.contains('has-gallery-entry');
      if (hasData !== hasClass) {
        console.warn(`Mismatch for ${date}: hasData=${hasData}, hasClass=${hasClass}`);
      }
    });
  }
}