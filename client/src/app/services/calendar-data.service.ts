/**
 * ===========================================================================
 * CalendarDataService - Data Management Service for Calendar Gallery
 * ============================================================================
 * 
 * Manages all gallery data (photos and text) for calendar dates.
 * Loads data from server when app starts.
 * Saves changes to server when user edits gallery items.
 * Keeps local cache in memory for fast access.
 * Notifies components when data changes.
 * 
 * Needs: ApiService for server communication
 */

import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable, forkJoin, of } from 'rxjs';
import { map, switchMap, catchError, tap } from 'rxjs/operators';
import { ApiService } from './api.service';
import { GalleryItem, GalleryPhoto, CreateEntryRequest } from '../models/gallery.models';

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
    // Load existing data from server when service starts (only in browser)
    if (isPlatformBrowser(this.platformId)) {
      this.loadFromServer();
    }
  }

  /**
   * Updates gallery data for a specific date
   * Deletes all existing items first, then creates new ones to keep server in sync
   */
  updateGalleryData(date: string, items: GalleryItem[]): Observable<boolean> {
    return new Observable(observer => {
      // Step 1: Get existing entries from server
      this.apiService.getGalleryByDate(date).pipe(
        switchMap(response => {
          // Extract items from server response
          const existingItems = response['data']?.items || response.items || [];
          
          // Step 2: Delete existing entries if any exist
          if (existingItems && existingItems.length > 0) {
            console.log(`Deleting ${existingItems.length} existing entries for ${date}`);
            
            // Create delete request for each existing item
            const deleteRequests = existingItems.map((item: { id: string; }) => 
              this.apiService.deleteEntry(item.id).pipe(
                tap(() => console.log(` Deleted entry ${item.id}`)),
                catchError(error => {
                  console.error(`Failed to delete entry ${item.id}:`, error);
                  throw error;  // Stop operation if delete fails (fail fast)
                })
              )
            );
            
            // Wait for all delete operations to complete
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
          // Create request object for each new item
          const createRequests = items.map(item => {
            const request: CreateEntryRequest = {
              text: item.text,
              image: item.image || undefined
            };
            return this.apiService.createEntry(date, request);
          });
          
          // Wait for all create operations to complete
          return forkJoin(createRequests);
        })
      ).subscribe({
        // Success case: all operations completed
        next: (createdItems) => {
          console.log(`Successfully updated ${date} with ${createdItems.length} items`);
          
          // Update local cache with new data
          this.galleryDataMap.set(date, createdItems);
          // Notify all subscribers that data has changed
          this.dataSubject.next(new Map(this.galleryDataMap));
          
          observer.next(true);
          observer.complete();
        },
        // Error case: something went wrong
        error: (error) => {
          console.error(`Failed to update ${date}:`, error);
          observer.error(error);
        }
      });
    });
  }

  /**
   * Gets gallery data for a specific date from local cache
   */
  getGalleryData(date: string): GalleryItem[] {
    return this.galleryDataMap.get(date) || [];
  }

  /**
   * Checks if a date has any meaningful gallery data
   */
  hasDataForDate(date: string): boolean {
    const items = this.galleryDataMap.get(date);
    return items !== undefined && items.length > 0 && 
           items.some(item => 
             // Check if item has real text content (not empty or placeholder)
             (item.text && item.text.trim() !== '' && 
              item.text.trim() !== 'You can enter your text for this calendar day here. Describe events, notes or important information.') || 
             // Check if item has image content
             (item.image && item.image !== '' && item.image !== null)
           );
  }

  /**
   * Gets all dates that have gallery data
   */
  getAllDatesWithData(): string[] {
    return Array.from(this.galleryDataMap.keys()).filter(date => this.hasDataForDate(date));
  }

  /**
   * Loads initial data from server when service starts
   */
  private loadFromServer(): void {
    // Get list of all dates that have gallery data
    this.apiService.getAllDatesWithData().subscribe({
      // Success case: got list of dates
      next: (dates) => {
        if (dates.length > 0) {
          this.loadGalleryDataForDates(dates);
        } else {
          this.dataSubject.next(new Map());
        }
      },
      // Error case: couldn't get dates list
      error: (_error) => {
        // Fallback to empty state - app continues to work
        this.dataSubject.next(new Map());
      }
    });
  }

  /**
   * Loads gallery data for multiple dates from server
   */
  private loadGalleryDataForDates(dates: string[]): void {
    // Create request for each date
    const requests = dates.map(date => 
      this.apiService.getGalleryByDate(date).pipe(
        map(response => ({ 
          date, 
          items: this.convertBackendItemsToFrontendFormat(response.items)
        })),
        catchError(_error => {
          return of({ date, items: [] });
        })
      )
    );

    // Wait for all requests to complete
    forkJoin(requests).subscribe({
      // Success case: got data for all dates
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
        
        // Notify subscribers that data is loaded
        this.dataSubject.next(new Map(this.galleryDataMap));
      },
      // Error case: couldn't load gallery data
      error: (_error) => {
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
      image: item.image || null,
      photos: item.photos || []
    }));
  }

  /**
   * Upload photo to existing gallery item
   */
  uploadPhoto(date: string, itemId: string, file: File): Observable<boolean> {
    return this.apiService.addPhoto(itemId, file).pipe(
      map(photoResponse => {
        // Update local state after successful upload
        const items = this.galleryDataMap.get(date) || [];
        const item = items.find(i => i.id === itemId);
        
        if (item) {
          if (!item.photos) item.photos = [];
          
          // Create photo object from server response
          const newPhoto: GalleryPhoto = {
            id: photoResponse.id,
            imageUrl: photoResponse.imageUrl
          };
          
          item.photos.push(newPhoto);
          
          // Set as main image if this is the first photo
          if (!item.image) {
            item.image = photoResponse.imageUrl;
          }
          
          // Update the map and notify subscribers
          this.galleryDataMap.set(date, items);
          this.dataSubject.next(new Map(this.galleryDataMap));
        }
        
        return true;
      }),
      catchError(error => {
        throw error;
      })
    );
  }

  /**
   * Force refresh data from server
   */
  refreshFromServer(): Observable<boolean> {
    return new Observable(observer => {
      this.loadFromServer();
      // Simple success indicator after short delay
      setTimeout(() => {
        observer.next(true);
        observer.complete();
      }, 1000);
    });
  }
  
  }
