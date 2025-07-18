/**
 * ===========================================================================
 * CalendarComponent - Interactive Calendar with Gallery
 * ============================================================================
 * 
 * User clicks date on calendar → gallery opens with photos/text for that date
 * User adds/edits content in gallery → calendar gets updated automatically
 * Calendar shows visual dots on dates that have content
 * Gallery can be closed by user
 * 
 * Needs: CalendarDataService, GalleryComponent, FullCalendar
 */

import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID, OnInit, AfterViewInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';

// FullCalendar library for calendar display
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions } from '@fullcalendar/core';

// Custom components and models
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

// Component class with Angular lifecycle interfaces
// OnInit = runs when component starts, AfterViewInit = runs after HTML loaded, OnDestroy = cleanup
export class CalendarComponent implements OnInit, AfterViewInit, OnDestroy {
  
  // Get reference to calendar element for DOM manipulation
  @ViewChild('calendar') calendarComponent!: ElementRef;
  
  // Calendar settings object for FullCalendar
  calendarOptions: CalendarOptions | undefined;
  
  // Currently selected date string (when user clicks on calendar)
  selectedDate: string | undefined = undefined;
  
  // Controls if gallery is visible or hidden
  showGallery: boolean = false;
  
  // Array of gallery items for the currently selected date
  currentGalleryItems: GalleryItem[] = [];
  
  // Subscription to listen for data changes from service
  private dataSubscription?: Subscription;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private calendarDataService: CalendarDataService
  ) {}
 
  // Runs when component starts
  async ngOnInit() {
    // Start listening for data changes from service
    this.subscribeToDataChanges();
    
    // Only initialize calendar in browser (not during server-side rendering)
    // This prevents errors when Angular tries to access window/document on server
    if (isPlatformBrowser(this.platformId)) {
      await this.initializeCalendar();
    }
  }
   // Runs after HTML is loaded - needed for DOM manipulation
  ngAfterViewInit() {
  // Wait 1000ms for FullCalendar to fully render before adding our custom functionality
    if (isPlatformBrowser(this.platformId)) {
      // Use setTimeout to ensure DOM is ready
      setTimeout(() => {
        this.addDateClickListeners();
        this.updateCalendarStyling();
      }, 500);
    }
  }

  ngOnDestroy() {
    // Clean up subscription to prevent memory leaks
    this.dataSubscription?.unsubscribe();
  }

  /**
   * Listen for data changes and update calendar display
   * Uses subscription to react to changes in real-time
   */
  private subscribeToDataChanges() {
    this.dataSubscription = this.calendarDataService.data$.subscribe(_dataMap => {
      // Update calendar styling whenever data changes
      this.updateCalendarStyling();
    });
  }

  /**
   * Set up FullCalendar with all configuration options
   * Uses dynamic import to reduce initial bundle size
   */
  private async initializeCalendar() {
    // Import plugin only when needed (lazy loading)
    const { default: dayGridPlugin } = await import('@fullcalendar/daygrid');

    // Configure all calendar options
    this.calendarOptions = {
      plugins: [dayGridPlugin],
      initialView: 'dayGridMonth',        // Show month view by default
      events: [],                         // No events, just dates
      headerToolbar: {
        left: '',
        center: 'prev,next today title',  // Navigation buttons in center
        right: '',
      },
      locale: 'en',                       // English language
      height: 'auto',                     // Adjust height automatically
      dayCellClassNames: 'clickable-date', // Add CSS class for styling
      dayCellDidMount: this.styleDayCell.bind(this),  // Style each day when created
      datesSet: this.onDatesSet.bind(this)            // Called when month changes
    };
  }

  /**
   * Filter out empty entries and placeholder text to get real content
   * Returns only gallery items that have actual content (not just placeholders)
   */
  private getValidItems(items: GalleryItem[]): GalleryItem[] {
    return items.filter(item => 
      // Check if item has real text content (not empty or placeholder)
      (item.text && 
       item.text.trim() !== '' && 
       item.text.trim() !== 'You can enter your text for this calendar day here. Describe events, notes or important information.') || 
      // Check if item has image content
      (item.image && item.image !== '' && item.image !== null)
    );
  }

  /**
   * Called when user navigates between months in calendar
   * Updates styling for the newly visible month
   */
  private onDatesSet() {
    if (isPlatformBrowser(this.platformId)) {
      // Small delay to ensure DOM is updated
      setTimeout(() => {
        this.updateCalendarStyling();
      }, 100);
    }
  }

  /**
   * Style individual day cells when calendar creates them
   * Adds visual indicators (dots) for dates that have content
   */
  private styleDayCell(info: any) {
    // Convert date object to string format for data service
    const dateStr = info.date.toISOString().split('T')[0];
    const hasData = this.calendarDataService.hasDataForDate(dateStr);
    
    // Remove existing styling first
    info.el.classList.remove('has-gallery-entry');
    info.el.removeAttribute('data-entry-count');
    
    // Add styling if date has content
    if (hasData) {
      const items = this.calendarDataService.getGalleryData(dateStr);
      const validItems = this.getValidItems(items);
      
      if (validItems.length > 0) {
        // Add CSS class for styling (shows dot indicator)
        info.el.classList.add('has-gallery-entry');
        // Add data attribute with number of items
        info.el.setAttribute('data-entry-count', validItems.length.toString());
      }
    }
  }

  /**
   * Update visual styling for all visible calendar days
   * Adds dots/indicators to dates that have gallery content
   */
  private updateCalendarStyling() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    setTimeout(() => {
      // Find all day cells in the currently visible calendar
      const allDayCells = document.querySelectorAll('.fc-daygrid-day[data-date]');
      
      // Loop through each day cell and update its styling
      allDayCells.forEach((dayCell: Element) => {
        const htmlElement = dayCell as HTMLElement;
        const dateStr = htmlElement.getAttribute('data-date');
        
        if (dateStr) {
          // Clear existing styling first
          htmlElement.classList.remove('has-gallery-entry');
          htmlElement.removeAttribute('data-entry-count');
          
          // Check if this date has any gallery content
          const hasData = this.calendarDataService.hasDataForDate(dateStr);
          
          if (hasData) {
            const items = this.calendarDataService.getGalleryData(dateStr);
            const validItems = this.getValidItems(items);
            
            // Add visual indicator if date has valid content
            if (validItems.length > 0) {
              htmlElement.classList.add('has-gallery-entry');
              htmlElement.setAttribute('data-entry-count', validItems.length.toString());
            }
          }
        }
      });
      
    }, 50);
  }

  /**
   * Add click event listeners to all calendar dates
   * Uses event delegation to handle clicks on dynamically created elements
   */
  private addDateClickListeners() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Find the calendar element
    const calendarElement = document.querySelector('full-calendar');
    if (calendarElement) {
      // Add single event listener using event delegation
      calendarElement.addEventListener('click', (event: Event) => {
        const target = event.target as HTMLElement;
        // Find the closest day cell element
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
   * Handle when user clicks on a calendar date
   * Resets and reopens gallery with content for the selected date
   */
  handleDateClick(dateStr: string) {
    // Force complete reset of gallery display
    this.showGallery = false;
    this.selectedDate = dateStr;
    this.currentGalleryItems = this.getGalleryItemsForDate(dateStr);
    
    // Show gallery again after short pause to ensure clean reload
    setTimeout(() => {
      this.showGallery = true;
    }, 50);
  }

  /**
   * Alternative method for opening gallery for specific date
   * Used by template when reopening gallery from info card
   */
  onDateSelected(date: string) {
    this.selectedDate = date;
    this.currentGalleryItems = this.getGalleryItemsForDate(date);
    this.showGallery = true;
  }

  /**
   * Handle changes from gallery component and save to service
   * Called whenever user adds/edits/deletes gallery items
   */
  onGalleryItemsChanged(items: GalleryItem[]): void {
    if (this.selectedDate) {
      // Update local data immediately for responsive UI
      this.currentGalleryItems = items;
      
      // Save changes to service (and eventually to server)
      this.calendarDataService.updateGalleryData(this.selectedDate, items)
        .subscribe({
          next: (success) => {
            if (success) {
              // Update calendar dots after successful save
              setTimeout(() => {
                this.updateCalendarStyling();
              }, 100);
            }
          },
          error: (error) => {
            // Error handling could be added here
          }
        });
    }
  }

  /**
   * Get gallery items for specific date with proper filtering
   * Returns only items with actual content (not empty placeholders)
   */
  getGalleryItemsForDate(date: string): GalleryItem[] {
    const items = this.calendarDataService.getGalleryData(date);
    
    // Only filter in browser to avoid server-side rendering issues
    if (isPlatformBrowser(this.platformId)) {
      const validItems = this.getValidItems(items);
      return validItems.map(item => ({
        ...item,
        photos: item.photos || []  // Ensure photos array exists
      }));
    }
    
    // Fallback for server-side rendering (return all items)
    return items.map(item => ({
      ...item,
      photos: item.photos || []
    }));
  }

  /**
   * Close gallery panel and reset all state
   * Hides gallery and clears selected date
   */
  closeGallery(): void {
    this.showGallery = false;
    this.selectedDate = undefined;
    this.currentGalleryItems = [];
  }

  /**
   * Check if specific date has any gallery content
   * Used by template to show info cards for dates with content
   */
  hasGalleryItems(date: string): boolean {
    return this.calendarDataService.hasDataForDate(date);
  }
}
