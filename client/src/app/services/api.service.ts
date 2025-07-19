/**
 * ===========================================================================
 * ApiService - HTTP Communication Service
 * ============================================================================
 * 
 * This is our "phone line" to the backend server. Handles everything:
 * - Upload and download photos
 * - Create, edit, delete diary entries
 * - Send JWT token with each request
 * - Convert server responses to frontend format
 * - Handle errors when things go wrong
 * 
 * Needs: HttpClient, AuthService for token management
 */

import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { 
  ApiResponse, 
  GalleryItem, 
  GalleryByDateResponse,
  CreateEntryRequest,
  UpdateEntryRequest,
  AddPhotoResponse
} from '../models/gallery.models';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  // Hardcoded for now - normally would come from environment file
  private apiUrl = 'http://localhost:3000/api';

  constructor(
    private http: HttpClient,        // Angular's HTTP client for all requests
    private authService: AuthService // Need this to get JWT token
  ) {
    this.logDebug('API Service initialized', { apiUrl: this.apiUrl });
  }

  /**
   * Creates HTTP headers with JWT token if user is logged in
   * Gets called before every request to include auth token
   */
  private getAuthHeaders(): { headers: HttpHeaders } {
    // Get token from auth service (might be undefined if not logged in)
    const token = this.authService.getToken();
    
    // Create standard headers
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      // Only add Authorization header if we have a token
      ...(token && { 'Authorization': `Bearer ${token}` })
    });

    return { headers };
  }

  /**
   * GET /api/gallery/dates
   * Gets all dates where user has entries
   * Used by calendar to show dots on days with content
   */
  getAllDatesWithData(): Observable<string[]> {
    this.logDebug('API: Getting all dates with data');
    
    return this.http.get<ApiResponse<string[]>>(
      `${this.apiUrl}/gallery/dates`,
      this.getAuthHeaders()  // Send JWT token along
    ).pipe(
      // Convert server response to frontend format
      map(response => {
        this.logDebug('API: getAllDatesWithData success', { 
          count: response.data?.length || 0 
        });
        // response.data contains array like ["2024-01-15", "2024-01-16"]
        return response.data || [];  // Return empty array if undefined
      }),
      // Handle errors
      catchError(error => this.handleError('getAllDatesWithData', error))
    );
  }

  /**
   * GET /api/gallery/date/:date
   * Gets all entries for a specific date
   * Date format: "YYYY-MM-DD" like "2024-01-15"
   */
  getGalleryByDate(date: string): Observable<GalleryByDateResponse> {
    this.logDebug('API: Getting gallery for date', { date });
    
    return this.http.get<ApiResponse<GalleryByDateResponse>>(
      `${this.apiUrl}/gallery/date/${date}`,  // URL with date in it
      this.getAuthHeaders()
    ).pipe(
      map(response => {
        // If server returns nothing, create default structure
        const data = response.data || { date, items: [], count: 0 };
        this.logDebug('API: getGalleryByDate success', { 
          date, 
          itemCount: data.count 
        });
        return data;
      }),
      catchError(error => this.handleError('getGalleryByDate', error))
    );
  }

  /**
   * POST /api/gallery/date/:date
   * Creates new diary entry for a date
   * Request can contain text and/or image
   */
  createEntry(date: string, request: CreateEntryRequest): Observable<GalleryItem> {
    this.logDebug('API: Creating entry', { 
      date, 
      hasText: !!request.text,    // !! converts to boolean
      hasImage: !!request.image 
    });
    
    return this.http.post<ApiResponse<GalleryItem>>(
      `${this.apiUrl}/gallery/date/${date}`,  // POST to /api/gallery/date/2024-01-15
      request,  // Body with text and/or image
      this.getAuthHeaders()
    ).pipe(
      map(response => {
        this.logDebug('API: createEntry success', { 
          date, 
          entryId: response.data?.id  // Server returns the new entry with ID
        });
        return response.data!;  // ! tells TypeScript that data is not undefined
      }),
      catchError(error => this.handleError('createEntry', error))
    );
  }

  /**
   * PUT /api/gallery/entry/:id
   * Updates existing entry
   * Can change text - photos are handled separately
   */
  updateEntry(id: string, request: UpdateEntryRequest): Observable<GalleryItem> {
    this.logDebug('API: Updating entry', { id });
    
    return this.http.put<ApiResponse<GalleryItem>>(
      `${this.apiUrl}/gallery/entry/${id}`,  // PUT to /api/gallery/entry/123abc
      request,  // New text content
      this.getAuthHeaders()
    ).pipe(
      map(response => {
        this.logDebug('API: updateEntry success', { id });
        return response.data!;  // Return updated entry
      }),
      catchError(error => this.handleError('updateEntry', error))
    );
  }

  /**
   * DELETE /api/gallery/entry/:id
   * Deletes an entry completely
   * All photos get deleted too
   */
  deleteEntry(id: string): Observable<void> {
    this.logDebug('API: Deleting entry', { id });
    
    return this.http.delete<ApiResponse<void>>(
      `${this.apiUrl}/gallery/entry/${id}`,
      this.getAuthHeaders()
    ).pipe(
      map(() => {
        this.logDebug('API: deleteEntry success', { id });
        return void 0;  // Return nothing for delete
      }),
      catchError(error => this.handleError('deleteEntry', error))
    );
  }

  /**
   * POST /api/gallery/entry/:entryId/photo
   * Adds photo to existing entry
   * Uses FormData because we're uploading a file
   */
  addPhoto(entryId: string, file: File, caption?: string): Observable<AddPhotoResponse> {
    this.logDebug('API: Adding photo', { 
      entryId, 
      fileName: file.name, 
      fileSize: file.size,
      url: `${this.apiUrl}/gallery/entry/${entryId}/photo`
    });
    
    // Create FormData for file upload
    const formData = new FormData();
    formData.append('image', file);  // The actual file
    if (caption) {
      formData.append('caption', caption);  // Optional caption
    }

    // Special headers for file upload - don't set Content-Type!
    // Browser sets it automatically with boundary for multipart/form-data
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      ...(token && { 'Authorization': `Bearer ${token}` })
      // Important: NO Content-Type here!
    });

    return this.http.post<{success: boolean, data: AddPhotoResponse, message: string}>(
      `${this.apiUrl}/gallery/entry/${entryId}/photo`, 
      formData,  // Send the FormData with file
      { headers }
    ).pipe(
      map(response => {
        this.logDebug('API: addPhoto success', { 
          entryId, 
          photoId: response.data?.id,
          imageUrl: response.data?.imageUrl
        });
        
        // Check if upload actually worked
        if (!response.success || !response.data) {
          throw new Error(response.message || 'Photo upload failed');
        }
        
        return response.data;
      }),
      catchError(error => this.handleError('addPhoto', error))
    );
  }

  /**
   * Converts relative image URLs to full URLs
   * Server sends "/uploads/photo123.jpg" → we need "http://localhost:3000/uploads/photo123.jpg"
   */
  getFullImageUrl(imageUrl: string): string {
    if (!imageUrl) {
      return '';  // No URL = empty string
    }
    
    // Already full URL? Just return it
    if (imageUrl.startsWith('http')) {
      return imageUrl; 
    }
    
    // Base64 data URL? Return as is
    if (imageUrl.startsWith('data:')) {
      return imageUrl;
    }
    
    // Build full URL from relative path
    const baseUrl = 'http://localhost:3000';
    const fullUrl = `${baseUrl}${imageUrl}`;
    
    // Debug log to check URL building
    console.log('[API] URL Generation (FIXED):', {
      environment_apiUrl: environment.apiUrl,
      baseUrl_hardcoded: baseUrl,
      imageUrl: imageUrl,
      finalUrl: fullUrl
    });
    
    return fullUrl;
  }

  /**
   * Get API URL for debugging
   */
  getApiUrl(): string {
    return this.apiUrl;
  }

  /**
   * Handle HTTP errors in a nice way
   * Converts technical errors to user-friendly messages
   */
  private handleError(operation: string, error: HttpErrorResponse) {
    let errorMessage = 'An unknown error occurred';
    
    // Client-side error (network issues, etc)
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Client error in ${operation}: ${error.error.message}`;
    } else {
      // Server-side error
      if (error.error && error.error.message) {
        errorMessage = error.error.message;  // Use server's error message
      } else {
        errorMessage = `Server error in ${operation}: ${error.status} ${error.message}`;
      }
    }
    
    // Log error details for debugging
    this.logDebug('API Error', { 
      operation, 
      errorMessage, 
      status: error.status,
      url: error.url 
    });
    
    // Return error as Observable that components can catch
    return throwError(() => new Error(errorMessage));
  }

  /**
   * Debug logging - only shows in development mode
   */
  private logDebug(message: string, data?: any) {
    if (environment.debugMode) {
      if (data !== undefined) {
        console.log(`[API] ${message}`, data);
      } else {
        console.log(`[API] ${message}`);
      }
    }
  }
}