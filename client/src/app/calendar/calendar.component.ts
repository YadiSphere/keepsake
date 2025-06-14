import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID, OnInit, AfterViewInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions } from '@fullcalendar/core';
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
  
  // Calendar configuration and state
  calendarOptions: CalendarOptions | undefined;
  selectedDate: string | undefined = undefined;
  showGallery: boolean = false;
  
  // Service subscription for reactive data updates
  private dataSubscription?: Subscription;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private calendarDataService: CalendarDataService
  ) {}

  async ngOnInit() {
    // Subscribe to data changes from service for real-time updates
    this.dataSubscription = this.calendarDataService.data$.subscribe(_dataMap => {
      this.updateCalendarStyling();
    });
    
    // Only initialize calendar in browser environment (not during SSR)
    if (isPlatformBrowser(this.platformId)) {
      const { default: dayGridPlugin } = await import('@fullcalendar/daygrid');

      this.calendarOptions = {
        plugins: [dayGridPlugin],
        initialView: 'dayGridMonth',
        events: [], // Using CSS-only markers instead of events
        headerToolbar: {
          left: '',
          center: 'prev,next today title',  // Centered navigation controls
          right: '',
        },
        locale: 'de',
        height: 'auto',
        dayCellClassNames: 'clickable-date',
        dayCellDidMount: this.styleDayCell.bind(this),  // Style cells on render
        datesSet: this.onDatesSet.bind(this)  // Handle month navigation
      };
    }
  }

  ngAfterViewInit() {
    // Wait for DOM to be ready before adding listeners
    setTimeout(() => {
      this.addDateClickListeners();
      this.updateCalendarStyling();  // Apply initial styling
    }, 500);
  }

  ngOnDestroy() {
    // Clean up subscription to prevent memory leaks
    this.dataSubscription?.unsubscribe();
  }

  /* === Calendar Event Handlers === */

  // Triggered when user navigates between months
  private onDatesSet() {
    setTimeout(() => {
      this.updateCalendarStyling();  // Re-apply styling for new month
    }, 100);
  }

  // Style individual day cells when they're created
  private styleDayCell(info: any) {
    const dateStr = info.date.toISOString().split('T')[0];
    const hasData = this.calendarDataService.hasDataForDate(dateStr);
    
    // Reset styling to prevent stale classes
    info.el.classList.remove('has-gallery-entry');
    info.el.removeAttribute('data-entry-count');
    
    if (hasData) {
      const items = this.calendarDataService.getGalleryData(dateStr);
      // Filter out default placeholder text and empty entries
      const validItems = items.filter(item => 
        (item.text && item.text.trim() !== '' && item.text.trim() !== 'You can enter your text for this calendar day here. Describe events, notes or important information.') || 
        (item.image && item.image !== '')
      );
      
      if (validItems.length > 0) {
        info.el.classList.add('has-gallery-entry');
        info.el.setAttribute('data-entry-count', validItems.length.toString());
      }
    }
  }

  /* === Styling Updates === */

  // Update styling for all visible day cells
  private updateCalendarStyling() {
    setTimeout(() => {
      const allDayCells = document.querySelectorAll('.fc-daygrid-day[data-date]');
      
      allDayCells.forEach((dayCell: Element) => {
        const htmlElement = dayCell as HTMLElement;
        const dateStr = htmlElement.getAttribute('data-date');
        
        if (dateStr) {
          // Clean existing styling first
          htmlElement.classList.remove('has-gallery-entry');
          htmlElement.removeAttribute('data-entry-count');
          
          // Check if this date has valid gallery entries
          const hasData = this.calendarDataService.hasDataForDate(dateStr);
          
          if (hasData) {
            const items = this.calendarDataService.getGalleryData(dateStr);
            // Only count items with actual content (not placeholder text)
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

  /* === User Interaction Handlers === */

  // Add click listeners to calendar dates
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

  // Handle date click to open gallery
  handleDateClick(dateStr: string) {
    console.log("Date clicked:", dateStr);
    this.selectedDate = dateStr;
    this.showGallery = true;
  }

  // Alternative method for date selection
  onDateSelected(date: string) {
    this.selectedDate = date;
    this.showGallery = true;
  }

  /* === Gallery Integration === */

  // Handle gallery data changes from child component
  onGalleryItemsChanged(items: GalleryItem[]) {
    if (this.selectedDate) {
      // Update data service with new gallery items
      this.calendarDataService.updateGalleryData(this.selectedDate, items);
      
      // Immediately update visual indicator for current date
      setTimeout(() => {
        const dayCell = document.querySelector(`.fc-daygrid-day[data-date="${this.selectedDate}"]`) as HTMLElement;
        if (dayCell) {
          // Reset styling
          dayCell.classList.remove('has-gallery-entry');
          dayCell.removeAttribute('data-entry-count');
          
          // Check for valid content (exclude placeholder text)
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

  // Get gallery items for specific date
  getGalleryItemsForDate(date: string): GalleryItem[] {
    return this.calendarDataService.getGalleryData(date);
  }

  // Close gallery view
  closeGallery() {
    this.showGallery = false;
    this.selectedDate = undefined;
  }

  // Check if date has gallery items
  hasGalleryItems(date: string): boolean {
    return this.calendarDataService.hasDataForDate(date);
  }

 
  }
