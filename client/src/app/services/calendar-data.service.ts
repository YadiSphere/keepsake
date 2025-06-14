import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

/**
 * Represents a single item in the gallery
 */
export interface GalleryItem {
  id: number;        // Unique identifier for the item
  image?: string;    // Optional: base64 image data or image URL
  text: string;      // Text content/description for the item
  date?: string;     // Optional: date when item was created
}

/**
 * Service that manages calendar gallery data
 * Stores data in browser's localStorage and provides reactive updates
 */
@Injectable({
  providedIn: 'root'  // Available throughout the entire app
})
export class CalendarDataService {
  // Internal storage: Maps date strings to arrays of gallery items
  private galleryDataMap = new Map<string, GalleryItem[]>();
  
  // Observable subject that notifies components when data changes
  private dataSubject = new BehaviorSubject<Map<string, GalleryItem[]>>(new Map());
  
  // Public observable that components can subscribe to for data updates
  public data$ = this.dataSubject.asObservable();

  constructor() {
    // Load existing data from browser storage when service starts
    this.loadFromLocalStorage();
  }

  /**
   * Updates gallery data for a specific date
   * @param date - Date string in format 'YYYY-MM-DD'
   * @param items - Array of gallery items for that date
   */
  updateGalleryData(date: string, items: GalleryItem[]) {
    // Store the data in memory
    this.galleryDataMap.set(date, items);
    
    // Notify all subscribers about the change
    this.dataSubject.next(new Map(this.galleryDataMap));
    
    // Save to browser storage for persistence
    this.saveToLocalStorage();
  }

  /**
   * Gets gallery data for a specific date
   * @param date - Date string in format 'YYYY-MM-DD'
   * @returns Array of gallery items, or empty array if no data exists
   */
  getGalleryData(date: string): GalleryItem[] {
    return this.galleryDataMap.get(date) || [];
  }

  /**
   * Checks if a date has any meaningful gallery data
   * @param date - Date string to check
   * @returns true if date has items with content (text or image)
   */
  hasDataForDate(date: string): boolean {
    const items = this.galleryDataMap.get(date);
    return items !== undefined && items.length > 0 && 
           items.some(item => item.text.trim() !== '' || item.image !== '');
  }

  /**
   * Gets all dates that have gallery data
   * @returns Array of date strings that contain gallery items
   */
  getAllDatesWithData(): string[] {
    return Array.from(this.galleryDataMap.keys()).filter(date => this.hasDataForDate(date));
  }

  /**
   * Migration helper: Import data from old storage format
   * Used when upgrading from previous version of the app
   * @param legacyData - Old data format as plain object
   */
  importLegacyData(legacyData: { [key: string]: GalleryItem[] }) {
    // Convert old object format to new Map format
    Object.entries(legacyData).forEach(([date, items]) => {
      this.galleryDataMap.set(date, items);
    });
    
    // Update all subscribers with new data
    this.dataSubject.next(new Map(this.galleryDataMap));
    
    // Save in new format
    this.saveToLocalStorage();
  }

  /**
   * Saves current data to browser's localStorage
   * Private method - only used internally
   */
  private saveToLocalStorage() {
    try {
      // Convert Map to plain object for JSON serialization
      const dataObject = Object.fromEntries(this.galleryDataMap);
      
      // Store as JSON string in localStorage
      localStorage.setItem('calendarGalleryData', JSON.stringify(dataObject));
    } catch (e) {
      // Handle errors (e.g., storage quota exceeded, private browsing)
      console.warn('Could not save to localStorage:', e);
    }
  }

  /**
   * Loads data from browser's localStorage when service initializes
   * Also handles migration from old data format
   * Private method - only used internally
   */
  private loadFromLocalStorage() {
    try {
      // Try to load new data format first
      const stored = localStorage.getItem('calendarGalleryData');
      if (stored) {
        const dataObject = JSON.parse(stored);
        // Convert plain object back to Map
        this.galleryDataMap = new Map(Object.entries(dataObject));
        // Notify subscribers that data is loaded
        this.dataSubject.next(new Map(this.galleryDataMap));
        return;
      }

      // Migration: Try to load old data format if new format doesn't exist
      const oldData = localStorage.getItem('calendarGallery');
      if (oldData) {
        const parsedOldData = JSON.parse(oldData);
        // Import old data using migration method
        this.importLegacyData(parsedOldData);
        // Clean up old data after successful migration
        localStorage.removeItem('calendarGallery');
      }
    } catch (e) {
      // Handle JSON parsing errors or other localStorage issues
      console.warn('Could not load from localStorage:', e);
    }
  }
}