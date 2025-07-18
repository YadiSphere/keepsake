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

// Angular core imports
import { CommonModule } from '@angular/common';
import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';

// FullCalendar library for calendar display
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';

// Our custom components and models
import { GalleryComponent } from '../gallery/gallery.component';
import { GalleryItem } from '../models/gallery.models';
import { CalendarDataService } from '../services/calendar-data.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-calendar',                // HTML tag: <app-calendar>
  standalone: true,                        // Standalone component (Angular 14+)
  imports: [CommonModule, FullCalendarModule, FormsModule, GalleryComponent],
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.scss']
})
// Component class with Angular lifecycle interfaces
// OnInit = runs when component starts, AfterViewInit = runs after HTML loaded, OnDestroy = cleanup
export class CalendarComponent implements OnInit, AfterViewInit, OnDestroy {
  
  // Calendar settings object for FullCalendar
  calendarOptions: CalendarOptions = {};
  
  // Currently selected date (YYYY-MM-DD format)
  selectedDate: string = '';
  
  // Controls if gallery is visible or hidden
  showGallery: boolean = false;
  
  // Photos and text for the selected date
  currentGalleryItems: GalleryItem[] = [];
  
  // Subscription to listen for data changes - needs to be unsubscribed to prevent memory leaks
  private dataSubscription?: Subscription;

  // Constructor - inject the data service
  constructor(private calendarDataService: CalendarDataService) {}

  // Runs when component starts
  ngOnInit() {
    this.setupCalendar();
    this.subscribeToDataChanges();
  }

  // Runs after HTML is loaded - needed for DOM manipulation
  ngAfterViewInit() {
    // Wait 1000ms for FullCalendar to fully render before adding our custom functionality
    // Without this delay, the calendar DOM elements might not exist yet
    setTimeout(() => {
      this.addDateClickListeners();
      this.updateCalendarDisplay();
    }, 1000);
  }

  // Cleanup when component is destroyed - prevents memory leaks
  ngOnDestroy() {
    if (this.dataSubscription) {
      this.dataSubscription.unsubscribe();
    }
  }

  /**
   * Setup the calendar configuration
   */
  private setupCalendar() {
    this.calendarOptions = {
      plugins: [dayGridPlugin],          // Use month view with day grid
      initialView: 'dayGridMonth',       // Start in month view
      headerToolbar: {
        left: '',
        center: 'prev,next today title', // Navigation buttons in center
        right: ''
      },
      height: 'auto',                    // Calendar adjusts height automatically
      events: [],                        // No built-in events, we use our own gallery system
      datesSet: () => {                  // Callback when user changes months (prev/next)
        // Need delay because calendar needs time to render new month
        setTimeout(() => {
          this.updateCalendarDisplay();  // Update visual indicators for new month
        }, 200);
      }
    };
  }

  /**
   * Listen for data changes to update calendar automatically
   * Uses RxJS Observable pattern for reactive updates
   */
  private subscribeToDataChanges() {
    // data$ emits whenever calendar data changes anywhere in the app
    this.dataSubscription = this.calendarDataService.data$.subscribe(() => {
      this.updateCalendarDisplay();  // Refresh visual indicators when data changes
    });
  }

  /**
   * Make calendar dates clickable using event delegation
   * Event delegation = one listener on parent instead of many on children (better performance)
   */
  private addDateClickListeners() {
    const calendarElement = document.querySelector('full-calendar');
    if (calendarElement) {
      // Add single click listener to parent calendar element
      calendarElement.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        
        // Find closest date cell - works even if user clicks on text inside the cell
        // closest() searches up the DOM tree to find matching element
        const dateCell = target.closest('[data-date]') as HTMLElement;
        
        if (dateCell) {
          // Get date string from HTML data attribute (format: YYYY-MM-DD)
          const dateStr = dateCell.getAttribute('data-date');
          if (dateStr) {
            this.openGalleryForDate(dateStr);
          }
        }
      });
    }
  }

  /**
   * Add visual indicators (CSS classes) to dates that have content
   * This shows users which dates have photos/text stored
   */
  private updateCalendarDisplay() {
    // Small delay to ensure DOM updates are complete
    setTimeout(() => {
      // Find all date cells in the calendar DOM
      const dateCells = document.querySelectorAll('[data-date]');
      
      // Loop through each date cell to check if it has content
      dateCells.forEach((cell) => {
        const htmlCell = cell as HTMLElement;
        const dateStr = htmlCell.getAttribute('data-date');
        
        if (dateStr) {
          // First remove any existing visual indicator
          htmlCell.classList.remove('has-gallery-entry');
          
          // Check if this date has any stored data
          if (this.calendarDataService.hasDataForDate(dateStr)) {
            // Get all items for this date
            const items = this.calendarDataService.getGalleryData(dateStr);
            
            // Filter out empty/placeholder items to count only real content
            const validItems = this.filterValidItems(items);
            
            // If there are valid items, add CSS class for visual styling
            if (validItems.length > 0) {
              htmlCell.classList.add('has-gallery-entry');
            }
          }
        }
      });
    }, 100);
  }

  /**
   * Filter out empty items and placeholder text to count only real content
   * Placeholder text is the default message shown when no content exists
   */
  private filterValidItems(items: GalleryItem[]): GalleryItem[] {
    return items.filter(item => {
      // Check if item has meaningful text content
      const hasText = item.text && 
                     item.text.trim() !== '' &&  // Not empty string
                     // Not the placeholder text that appears by default
                     !item.text.includes('You can enter your text for this calendar day here');
      
      // Check if item has an image file
      const hasImage = item.image && item.image !== '';
      
      // Item is valid if it has either real text OR an image
      return hasText || hasImage;
    });
  }

  /**
   * Open gallery for clicked date
   * This is the main action when user clicks a calendar date
   */
  openGalleryForDate(dateStr: string) {
    this.selectedDate = dateStr;                                    // Store which date was selected
    this.currentGalleryItems = this.getGalleryItemsForDate(dateStr); // Load content for this date
    this.showGallery = true;                                        // Show gallery component
  }

  /**
   * Alternative method for date selection - used by template buttons
   */
  onDateSelected(date: string) {
    this.selectedDate = date;                    // Set selected date
    this.currentGalleryItems = this.getGalleryItemsForDate(date);  // Load items
    this.showGallery = true;                     // Show gallery
  }

  /**
   * Handle changes from gallery component
   * Called via (itemsChanged) event when user adds/edits/deletes content
   */
  onGalleryItemsChanged(items: GalleryItem[]) {
    if (this.selectedDate) {
      // Update local state immediately for responsive UI
      this.currentGalleryItems = items;
      
      // Save data to service (persistent storage)
      // Using Observable pattern with subscribe for async operation
      this.calendarDataService.updateGalleryData(this.selectedDate, items).subscribe({
        next: (success) => {              // Success callback
          if (success) {
            console.log('Data saved successfully');
            this.updateCalendarDisplay(); // Update visual indicators after save
          }
        },
        error: (error) => {               // Error callback
          console.error('Error saving data:', error);
        }
      });
    }
  }

  /**
   * Get gallery items for specific date
   * Returns array with all photos and text for the given date
   */
  getGalleryItemsForDate(date: string): GalleryItem[] {
    const items = this.calendarDataService.getGalleryData(date);
    
    // Ensure each item has photos array - defensive programming
    // Some items might not have photos property, so we add empty array as fallback
    return items.map(item => ({
      ...item,                           // Keep all existing properties
      photos: item.photos || []          // Add empty photos array if missing
    }));
  }

  /**
   * Close the gallery and reset state
   */
  closeGallery() {
    this.showGallery = false;            // Hide gallery component
    this.selectedDate = '';              // Clear selected date
    this.currentGalleryItems = [];       // Clear items to free memory
  }

  /**
   * Check if date has gallery items - used by template
   */
  hasGalleryItems(date: string): boolean {
    return this.calendarDataService.hasDataForDate(date);
  }
}