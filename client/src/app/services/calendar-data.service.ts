import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, forkJoin, of } from 'rxjs';
import { map, switchMap, catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import { GalleryItem, GalleryPhoto, CreateEntryRequest } from '../models/gallery.models';

/**
 * Service that manages calendar gallery data
 * Uses HTTP backend instead of localStorage and provides reactive updates
 */
@Injectable({
  providedIn: 'root'
})
export class CalendarDataService {
  // Internal storage: Maps date strings to arrays of gallery items
  private galleryDataMap = new Map<string, GalleryItem[]>();
  
  // Recognizable(Observable) subject that notifies components when data changes
  private dataSubject = new BehaviorSubject<Map<string, GalleryItem[]>>(new Map());
  
  // Public Recognizable(observable) that components can subscribe to for data updates
  public data$ = this.dataSubject.asObservable();

  constructor(private apiService: ApiService) {
    // Load existing data from HTTP backend when service starts
    this.logDebug('CalendarDataService initialized with HTTP backend');
    this.loadFromServer();
  }

  /**
   * Updates gallery data for a specific date
   * Saves to HTTP backend using delete+create approach (needed for proper delete functionality)
   * @param date - Date string in format 'YYYY-MM-DD'
   * @param items - Array of gallery items for that date
   * @returns Observable<boolean> - Success status
   */
  updateGalleryData(date: string, items: GalleryItem[]): Observable<boolean> {
    this.logDebug('Updating gallery data', { date, itemCount: items.length });
    
    return new Observable(observer => {
      // Get existing entries for this date and delete them first
      // This is needed so that deleted items are actually removed from server
      this.apiService.getGalleryByDate(date).pipe(
        switchMap(response => {
          // Delete existing entries (with error handling for missing entries)
          if (response.items.length === 0) {
            this.logDebug('No existing entries to delete', { date });
            return of([]);
          }
          
          this.logDebug('Deleting existing entries', { date, count: response.items.length });
          
          // Delete each entry with error handling (ignore 404 errors)
          const deleteRequests = response.items.map(item => 
            this.apiService.deleteEntry(item.id).pipe(
              catchError(error => {
                this.logDebug('Error deleting entry (ignoring)', { 
                  entryId: item.id, 
                  error: error.message 
                });
                // Ignore delete errors and continue
                return of(null);
              })
            )
          );
          
          return forkJoin(deleteRequests);
        }),
        switchMap(() => {
          // Create new entries from current items
          if (items.length === 0) {
            this.logDebug('No new items to create (all items were deleted)', { date });
            return of([]);
          }
          
          this.logDebug('Creating new entries', { date, count: items.length });
          const createRequests = items.map(item => {
            const request: CreateEntryRequest = {
              text: item.text,
              image: item.image || undefined // Convert null to undefined
            };
            return this.apiService.createEntry(date, request);
          });
          
          return forkJoin(createRequests);
        })
      ).subscribe({
        next: (createdItems) => {
          this.logDebug('Successfully saved items to server', { 
            date, 
            savedCount: createdItems.length 
          });
          
          // Update local storage in memory
          this.galleryDataMap.set(date, createdItems);
          
          // Notify all subscribers about the change
          this.dataSubject.next(new Map(this.galleryDataMap));
          
          observer.next(true);
          observer.complete();
        },
        error: (error) => {
          this.logDebug('Error updating gallery data', { date, error: error.message });
          observer.error(error);
        }
      });
    });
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
           items.some(item => 
             (item.text && item.text.trim() !== '' && 
              item.text.trim() !== 'You can enter your text for this calendar day here. Describe events, notes or important information.') || 
             (item.image && item.image !== '' && item.image !== null)
           );
  }

  /**
   * Gets all dates that have gallery data
   * @returns Array of date strings that contain gallery items
   */
  getAllDatesWithData(): string[] {
    return Array.from(this.galleryDataMap.keys()).filter(date => this.hasDataForDate(date));
  }

  /**
   * Loads data from HTTP backend
   */
  private loadFromServer(): void {
    this.logDebug('Loading data from server...');
    
    this.apiService.getAllDatesWithData().subscribe({
      next: (dates) => {
        this.logDebug('Loaded dates from server', { dates, count: dates.length });
        if (dates.length > 0) {
          this.loadGalleryDataForDates(dates);
        } else {
          this.logDebug('No dates found on server');
          this.dataSubject.next(new Map());
        }
      },
      error: (error) => {
        this.logDebug('Error loading dates from server', { error: error.message });
        // Fallback to empty state - app continues to work
        this.dataSubject.next(new Map());
      }
    });
  }

  /**
   * Loads gallery data for multiple dates from server
   * @param dates Array of date strings to load
   */
  private loadGalleryDataForDates(dates: string[]): void {
    this.logDebug('Loading gallery data for dates', { dates });
    
    const requests = dates.map(date => 
      this.apiService.getGalleryByDate(date).pipe(
        map(response => ({ 
          date, 
          items: this.convertBackendItemsToFrontendFormat(response.items)
        })),
        catchError(error => {
          this.logDebug('Error loading data for specific date', { date, error: error.message });
          return of({ date, items: [] });
        })
      )
    );

    forkJoin(requests).subscribe({
      next: (results) => {
        // Rebuild the gallery data map from server response
        this.galleryDataMap.clear();
        let totalItems = 0;
        
        results.forEach(({ date, items }) => {
          if (items.length > 0) {
            this.galleryDataMap.set(date, items);
            totalItems += items.length;
          }
        });
        
        this.logDebug('Successfully loaded gallery data from server', { 
          datesCount: this.galleryDataMap.size,
          totalItems
        });
        
        // Notify subscribers that data is loaded
        this.dataSubject.next(new Map(this.galleryDataMap));
      },
      error: (error) => {
        this.logDebug('Error loading gallery data from server', { error: error.message });
        this.dataSubject.next(new Map());
      }
    });
  }

  /**
   * Convert backend items to frontend format
   */
  private convertBackendItemsToFrontendFormat(items: GalleryItem[]): GalleryItem[] {
    return items.map(item => ({
      ...item,
      image: item.image || null, // Ensure null instead of undefined
      photos: item.photos || []
    }));
  }

  /**
   * Upload photo to existing gallery item
   * @param date Date of the gallery item
   * @param itemId Gallery item ID
   * @param file Image file to upload
   * @param caption Optional caption for the photo
   * @returns Observable<boolean> Success status
   */
  uploadPhoto(date: string, itemId: string, file: File, caption?: string): Observable<boolean> {
    this.logDebug('Uploading photo', { date, itemId, fileName: file.name });
    
    return this.apiService.addPhoto(itemId, file, caption).pipe(
      map(photoResponse => {
        // Update local state
        const items = this.galleryDataMap.get(date) || [];
        const item = items.find(i => i.id === itemId);
        
        if (item) {
          if (!item.photos) item.photos = [];
          
          const newPhoto: GalleryPhoto = {
            id: photoResponse.id,
            imageUrl: photoResponse.imageUrl,
            caption: photoResponse.caption
          };
          
          item.photos.push(newPhoto);
          
          // Set as main image if first photo
          if (!item.image) {
            item.image = photoResponse.imageUrl;
          }
          
          // Update the map and notify subscribers
          this.galleryDataMap.set(date, items);
          this.dataSubject.next(new Map(this.galleryDataMap));
          
          this.logDebug('Photo uploaded successfully', { date, itemId, photoId: photoResponse.id });
        }
        
        return true;
      }),
      catchError(error => {
        this.logDebug('Error uploading photo', { date, itemId, error: error.message });
        throw error;
      })
    );
  }

  /**
   * Migration helper: Import data from localStorage
   * @param legacyData - Old data format as plain object
   * @returns Observable<boolean> - Success status
   */
  importLegacyData(legacyData: { [key: string]: any[] }): Observable<boolean> {
    this.logDebug('Starting legacy data import', { 
      dateCount: Object.keys(legacyData).length 
    });
    
    return new Observable(observer => {
      const migrationPromises: Observable<boolean>[] = [];

      Object.entries(legacyData).forEach(([date, items]) => {
        if (items && items.length > 0) {
          // Convert old format to new format
          const convertedItems: GalleryItem[] = items.map((item: any, index: number) => ({
            id: `temp-${Date.now()}-${index}`, // Temporary ID, will be replaced by backend
            text: item.text || '',
            image: item.image || null,
            date: date,
            photos: []
          }));
          
          migrationPromises.push(this.updateGalleryData(date, convertedItems));
        }
      });

      if (migrationPromises.length === 0) {
        this.logDebug('No legacy data to migrate');
        observer.next(false);
        observer.complete();
        return;
      }

      forkJoin(migrationPromises).subscribe({
        next: () => {
          this.logDebug('Successfully migrated legacy data to server');
          observer.next(true);
          observer.complete();
        },
        error: (error) => {
          this.logDebug('Error migrating legacy data', { error: error.message });
          observer.error(error);
        }
      });
    });
  }

  /**
   * Load data from localStorage and migrate to server
   */
  migrateFromLocalStorage(): Observable<boolean> {
    return new Observable(observer => {
      try {
        // Try new format first
        const stored = localStorage.getItem('calendarGalleryData');
        if (stored) {
          const dataObject = JSON.parse(stored);
          this.importLegacyData(dataObject).subscribe({
            next: (success) => {
              if (success) {
                this.logDebug('Migration completed - localStorage data moved to server');
              }
              observer.next(success);
              observer.complete();
            },
            error: (error) => observer.error(error)
          });
          return;
        }

        // Try old format
        const oldData = localStorage.getItem('calendarGallery');
        if (oldData) {
          const parsedOldData = JSON.parse(oldData);
          this.importLegacyData(parsedOldData).subscribe({
            next: (success) => {
              if (success) {
                this.logDebug('Migration from old format completed');
              }
              observer.next(success);
              observer.complete();
            },
            error: (error) => observer.error(error)
          });
          return;
        }

        // No localStorage data found
        this.logDebug('No localStorage data found to migrate');
        observer.next(false);
        observer.complete();

      } catch (e) {
        this.logDebug('Error reading localStorage for migration', { error: e });
        observer.error(e);
      }
    });
  }

  /**
   * Force refresh data from server
   */
  refreshFromServer(): Observable<boolean> {
    this.logDebug('Forcing refresh from server');
    return new Observable(observer => {
      this.loadFromServer();
      // Simple success indicator
      setTimeout(() => {
        observer.next(true);
        observer.complete();
      }, 1000);
    });
  }

  /**
   * Debug current service state
   */
  debugCurrentState(): void {
    console.log('=== CALENDAR DATA SERVICE DEBUG ===');
    console.log('Gallery Data Map:', Object.fromEntries(this.galleryDataMap));
    console.log('Dates with data:', this.getAllDatesWithData());
    console.log('Total items:', Array.from(this.galleryDataMap.values()).reduce((sum, items) => sum + items.length, 0));
  }

  /**
   * Debug logging (only in development mode)
   */
  private logDebug(message: string, data?: any) {
    // Check for debug mode - in browser environment only
    const isDebugMode = typeof window !== 'undefined' && 
                       (window.location.hostname === 'localhost' || 
                        window.location.hostname.includes('127.0.0.1') ||
                        window.location.port === '4200');
    
    if (isDebugMode) {
      if (data !== undefined) {
        console.log(`[CalendarDataService] ${message}`, data);
      } else {
        console.log(`[CalendarDataService] ${message}`);
      }
    }
  }
}