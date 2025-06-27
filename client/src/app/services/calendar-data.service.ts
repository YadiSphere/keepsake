import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable, forkJoin, of } from 'rxjs';
import { map, switchMap, catchError, tap } from 'rxjs/operators';
import { ApiService } from './api.service';
import { GalleryItem, GalleryPhoto, CreateEntryRequest } from '../models/gallery.models';

/**
 * Service that manages calendar gallery data via HTTP backend
 */
@Injectable({
  providedIn: 'root'
})
export class CalendarDataService {
  // Internal storage: Maps date strings to arrays of gallery items
  private galleryDataMap = new Map<string, GalleryItem[]>();
  
  // Observable subject that notifies components when data changes
  private dataSubject = new BehaviorSubject<Map<string, GalleryItem[]>>(new Map());
  
  // Public observable that components can subscribe to for data updates
  public data$ = this.dataSubject.asObservable();

  constructor(
    private apiService: ApiService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    console.log('SERVICE CONSTRUCTOR #' + Math.random().toString().substr(2,6));

    // Load existing data from HTTP backend when service starts
    this.logDebug('CalendarDataService initialized with HTTP backend');
    this.loadFromServer();
  }

  /**
   * Updates gallery data for a specific date
   * @param date - Date string in format 'YYYY-MM-DD'
   * @param items - Array of gallery items for that date
   * @returns Observable<boolean> - Success status
   */
  updateGalleryData(date: string, items: GalleryItem[]): Observable<boolean> {
    this.logDebug('Starting update', { date, itemCount: items.length });
    
    return new Observable(observer => {
      // Step 1: Get existing entries
      this.apiService.getGalleryByDate(date).pipe(
        switchMap(response => {
          const existingItems = response['data']?.items || response.items || [];
          
          // Step 2: Delete existing entries
          if (existingItems && existingItems.length > 0) {
            console.log(`Deleting ${existingItems.length} existing entries for ${date}`);
            
            const deleteRequests = existingItems.map((item: { id: string; }) => 
              this.apiService.deleteEntry(item.id).pipe(
                tap(() => console.log(` Deleted entry ${item.id}`)),
                catchError(error => {
                  console.error(`Failed to delete entry ${item.id}:`, error);
                  throw error;
                })
              )
            );
            
            return forkJoin(deleteRequests);
          } else {
            console.log(`No existing entries to delete for ${date}`);
            return of([]);
          }
        }),
        switchMap(() => {
          // Step 3: Create new entries
          if (items.length === 0) {
            console.log(`No new items to create for ${date}`);
            return of([]);
          }
          
          console.log(`Creating ${items.length} new entries for ${date}`);
          const createRequests = items.map(item => {
            const request: CreateEntryRequest = {
              text: item.text,
              image: item.image || undefined
            };
            return this.apiService.createEntry(date, request);
          });
          
          return forkJoin(createRequests);
        })
      ).subscribe({
        next: (createdItems) => {
          console.log(`Successfully updated ${date} with ${createdItems.length} items`);
          
          // Update local cache and notify subscribers
          this.galleryDataMap.set(date, createdItems);
          this.dataSubject.next(new Map(this.galleryDataMap));
          
          observer.next(true);
          observer.complete();
        },
        error: (error) => {
          console.error(`Failed to update ${date}:`, error);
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
    // SSR-safe debug check
    const isDebugMode = isPlatformBrowser(this.platformId) && 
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