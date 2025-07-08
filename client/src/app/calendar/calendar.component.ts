import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID, OnInit, AfterViewInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions } from '@fullcalendar/core';
import { GalleryComponent } from '../gallery/gallery.component';
import { GalleryItem } from '../models/gallery.models';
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
  
  // Gallery items for current selected date
  currentGalleryItems: GalleryItem[] = [];
  
  // Service subscription for reactive data updates
  private dataSubscription?: Subscription;
  private readonly debugMode = this.isDebugMode();

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private calendarDataService: CalendarDataService
  ) {}

  async ngOnInit() {
    this.subscribeToDataChanges();
    
    if (isPlatformBrowser(this.platformId)) {
      await this.initializeCalendar();
    }
  }

  ngAfterViewInit() {
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        this.addDateClickListeners();
        this.updateCalendarStyling();
      }, 500);
    }
  }

  ngOnDestroy() {
    this.dataSubscription?.unsubscribe();
  }

  /**
   * Subscribe to data changes from service for real-time updates
   */
  private subscribeToDataChanges() {
    this.dataSubscription = this.calendarDataService.data$.subscribe(_dataMap => {
      this.updateCalendarStyling();
    });
  }

  /**
   * Initialize FullCalendar with configuration
   */
  private async initializeCalendar() {
    const { default: dayGridPlugin } = await import('@fullcalendar/daygrid');

    this.calendarOptions = {
      plugins: [dayGridPlugin],
      initialView: 'dayGridMonth',
      events: [],
      headerToolbar: {
        left: '',
        center: 'prev,next today title',
        right: '',
      },
      locale: 'en',
      height: 'auto',
      dayCellClassNames: 'clickable-date',
      dayCellDidMount: this.styleDayCell.bind(this),
      datesSet: this.onDatesSet.bind(this)
    };
  }

  /**
   * Check if app is running in debug mode
   */
  private isDebugMode(): boolean {
    return typeof window !== 'undefined' && 
           (window.location.hostname === 'localhost' || 
            window.location.hostname.includes('127.0.0.1') ||
            window.location.port === '4200');
  }

  /**
   * Log debug messages only in development mode
   */
  private logDebug(message: string, data?: any) {
    if (this.debugMode) {
      if (data !== undefined) {
        console.log(`[Calendar] ${message}`, data);
      } else {
        console.log(`[Calendar] ${message}`);
      }
    }
  }

  /**
   * Filter out placeholder text and empty entries to get valid items
   */
  private getValidItems(items: GalleryItem[]): GalleryItem[] {
    return items.filter(item => 
      (item.text && 
       item.text.trim() !== '' && 
       item.text.trim() !== 'You can enter your text for this calendar day here. Describe events, notes or important information.') || 
      (item.image && item.image !== '' && item.image !== null)
    );
  }

  /**
   * Triggered when user navigates between months
   */
  private onDatesSet() {
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        this.updateCalendarStyling();
      }, 100);
    }
  }

  /**
   * Style individual day cells when they're created
   */
  private styleDayCell(info: any) {
    const dateStr = info.date.toISOString().split('T')[0];
    const hasData = this.calendarDataService.hasDataForDate(dateStr);
    
    info.el.classList.remove('has-gallery-entry');
    info.el.removeAttribute('data-entry-count');
    
    if (hasData) {
      const items = this.calendarDataService.getGalleryData(dateStr);
      const validItems = this.getValidItems(items);
      
      if (validItems.length > 0) {
        info.el.classList.add('has-gallery-entry');
        info.el.setAttribute('data-entry-count', validItems.length.toString());
      }
    }
  }

  /**
   * Update styling for all visible day cells
   */
  private updateCalendarStyling() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    setTimeout(() => {
      const allDayCells = document.querySelectorAll('.fc-daygrid-day[data-date]');
      
      allDayCells.forEach((dayCell: Element) => {
        const htmlElement = dayCell as HTMLElement;
        const dateStr = htmlElement.getAttribute('data-date');
        
        if (dateStr) {
          htmlElement.classList.remove('has-gallery-entry');
          htmlElement.removeAttribute('data-entry-count');
          
          const hasData = this.calendarDataService.hasDataForDate(dateStr);
          
          if (hasData) {
            const items = this.calendarDataService.getGalleryData(dateStr);
            const validItems = this.getValidItems(items);
            
            if (validItems.length > 0) {
              htmlElement.classList.add('has-gallery-entry');
              htmlElement.setAttribute('data-entry-count', validItems.length.toString());
            }
          }
        }
      });
      
      this.logDebug('Calendar styling updated for all visible days');
    }, 50);
  }

  /**
   * Add click listeners to calendar dates
   */
  private addDateClickListeners() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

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

  /**
   * Handle date click to open gallery or update existing gallery
   */
  handleDateClick(dateStr: string) {
    this.logDebug('Date clicked:', dateStr);
    
    // FORCE RESET: Hide gallery briefly and reload
    this.showGallery = false;
    this.selectedDate = dateStr;
    this.currentGalleryItems = this.getGalleryItemsForDate(dateStr);
    
    // Show Gallery again after a short pause (completely reinitialized)
    setTimeout(() => {
      this.showGallery = true;
    }, 50);
  }

  /**
   * Alternative method for date selection
   */
  onDateSelected(date: string) {
    this.selectedDate = date;
    this.currentGalleryItems = this.getGalleryItemsForDate(date);
    this.showGallery = true;
  }

  /**
   * Handle gallery data changes from child component
   */
  onGalleryItemsChanged(items: GalleryItem[]): void {
    if (this.selectedDate) {
      // Updates currentGalleryItems immediately
      this.currentGalleryItems = items;
      
      this.calendarDataService.updateGalleryData(this.selectedDate, items)
        .subscribe({
          next: (success) => {
            if (success) {
              this.logDebug('Gallery data saved', { 
                date: this.selectedDate, 
                itemCount: items.length 
              });
              
              setTimeout(() => {
                this.updateCalendarStyling();
              }, 100);
            }
          },
          error: (error) => {
            this.logDebug('Error saving gallery data', { 
              date: this.selectedDate, 
              error: error.message 
            });
          }
        });
      
      this.logDebug('Gallery data updated', { 
        date: this.selectedDate, 
        totalItems: items.length 
      });
    }
  }

  /**
   * Get gallery items for specific date
   */
  getGalleryItemsForDate(date: string): GalleryItem[] {
    const items = this.calendarDataService.getGalleryData(date);
    
    // SSR-safe filtering only in the browser
    if (isPlatformBrowser(this.platformId)) {
      const validItems = this.getValidItems(items);
      return validItems.map(item => ({
        ...item,
        photos: item.photos || []
      }));
    }
    
    // Fallback for SSR: returns all Items
    return items.map(item => ({
      ...item,
      photos: item.photos || []
    }));
  }

  /**
   * Close gallery view
   */
  closeGallery(): void {
    this.showGallery = false;
    this.selectedDate = undefined;
    this.currentGalleryItems = [];
  }

  /**
   * Check if date has gallery items
   */
  hasGalleryItems(date: string): boolean {
    return this.calendarDataService.hasDataForDate(date);
  }
}