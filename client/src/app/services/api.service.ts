/**
 * ===========================================================================
 * ApiService - HTTP Communication Service
 * ============================================================================
 * 
 * Handles all HTTP requests to the backend server.
 * Manages authentication headers with JWT tokens.
 * Provides methods for gallery operations (CRUD).
 * Handles photo uploads with FormData.
 * Converts server responses to frontend models.
 * 
 * Needs: HttpClient, AuthService for token management
 */

import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';  // Angular HTTP client
import { Observable, throwError } from 'rxjs';  // RxJS for reactive programming
import { map, catchError } from 'rxjs/operators';  // RxJS operators for data transformation
import { 
  ApiResponse, 
  GalleryItem, 
  GalleryByDateResponse,
  CreateEntryRequest,
  UpdateEntryRequest,
  AddPhotoResponse
} from '../models/gallery.models';  // Type definitions for API responses
import { AuthService } from './auth.service';  // Service for authentication token management

@Injectable({
  providedIn: 'root'  // Available throughout the entire app
})
export class ApiService {
  // Base URL for all API requests to backend server
  private apiUrl = 'http://localhost:3000/api';

  // Constructor - gets services we need through dependency injection
  constructor(
    private http: HttpClient,    // Angular HTTP client for making requests
    private authService: AuthService  // Service to get authentication tokens
  ) {}

  /**
   * Get headers with authentication token for API requests
   * Creates HTTP headers with JWT token for authenticated requests
   */
  private getAuthHeaders(): { headers: HttpHeaders } {
    // Get current authentication token from auth service
    const token = this.authService.getToken();
    
    // Create headers with Content-Type and optional Authorization
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',  // Tell server we're sending JSON
      ...(token && { 'Authorization': `Bearer ${token}` })  // Add token if available
    });

    return { headers };
  }

  /**
   * Get all dates that have gallery data
   * Makes GET request to server to fetch list of dates with content
   * GET /api/gallery/dates
   */
  getAllDatesWithData(): Observable<string[]> {
    return this.http.get<ApiResponse<string[]>>(
      `${this.apiUrl}/gallery/dates`,  // Build full URL for request
      this.getAuthHeaders()            // Include authentication headers
    ).pipe(
      map(response => {
        // Extract data array from server response, or empty array if none
        return response.data || [];
      }),
      catchError(error => this.handleError('getAllDatesWithData', error))  // Handle any errors
    );
  }

  /**
   * Get gallery items for a specific date
   * Makes GET request to fetch all gallery entries for given date
   * GET /api/gallery/date/:date
   */
  getGalleryByDate(date: string): Observable<GalleryByDateResponse> {
    return this.http.get<ApiResponse<GalleryByDateResponse>>(
      `${this.apiUrl}/gallery/date/${date}`,  // Build URL with date parameter
      this.getAuthHeaders()                   // Include authentication headers
    ).pipe(
      map(response => {
        // Extract data from response or create default empty response
        const data = response.data || { date, items: [], count: 0 };
        return data;
      }),
      catchError(error => this.handleError('getGalleryByDate', error))  // Handle any errors
    );
  }

  /**
   * Create new gallery entry for a date
   * Makes POST request to server with entry data (text and optional image)
   * POST /api/gallery/date/:date
   */
  createEntry(date: string, request: CreateEntryRequest): Observable<GalleryItem> {
    return this.http.post<ApiResponse<GalleryItem>>(
      `${this.apiUrl}/gallery/date/${date}`,  // Build URL with date parameter
      request,                                // Send request body with entry data
      this.getAuthHeaders()                   // Include authentication headers
    ).pipe(
      map(response => {
        // Extract created gallery item from server response
        return response.data!;
      }),
      catchError(error => this.handleError('createEntry', error))  // Handle any errors
    );
  }

  /**
   * Update existing gallery entry
   * Makes PUT request to server with updated entry data
   * PUT /api/gallery/entry/:id
   */
  updateEntry(id: string, request: UpdateEntryRequest): Observable<GalleryItem> {
    return this.http.put<ApiResponse<GalleryItem>>(
      `${this.apiUrl}/gallery/entry/${id}`,  // Build URL with entry ID
      request,                               // Send request body with updated data
      this.getAuthHeaders()                  // Include authentication headers
    ).pipe(
      map(response => {
        // Extract updated gallery item from server response
        return response.data!;
      }),
      catchError(error => this.handleError('updateEntry', error))  // Handle any errors
    );
  }

  /**
   * Delete gallery entry by ID
   * Makes DELETE request to server to remove entry permanently
   * DELETE /api/gallery/entry/:id
   */
  deleteEntry(id: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(
      `${this.apiUrl}/gallery/entry/${id}`,  // Build URL with entry ID
      this.getAuthHeaders()                  // Include authentication headers
    ).pipe(
      map(() => {
        // Return void for successful deletion
        return void 0;
      }),
      catchError(error => this.handleError('deleteEntry', error))  // Handle any errors
    );
  }

  /**
   * Upload photo to existing gallery entry
   * Makes POST request with FormData containing image file and optional caption
   * POST /api/gallery/entry/:entryId/photo
   */
  addPhoto(entryId: string, file: File, caption?: string): Observable<AddPhotoResponse> {
    // Create FormData object for file upload
    const formData = new FormData();
    formData.append('image', file);  // Backend expects 'image' field name
    if (caption) {
      formData.append('caption', caption);  // Optional caption for the photo
    }

    // Create headers with auth token (don't set Content-Type for FormData)
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      ...(token && { 'Authorization': `Bearer ${token}` })  // Add token if available
    });

    return this.http.post<{success: boolean, data: AddPhotoResponse, message: string}>(
      `${this.apiUrl}/gallery/entry/${entryId}/photo`,  // Build URL with entry ID
      formData,    // Send FormData with file
      { headers }  // Use special headers for file upload
    ).pipe(
      map(response => {
        // Check if upload was successful
        if (!response.success || !response.data) {
          throw new Error(response.message || 'Photo upload failed');
        }
        
        // Return photo data from server response
        return response.data;
      }),
      catchError(error => this.handleError('addPhoto', error))  // Handle any errors
    );
  }

  /**
   * Convert relative image URLs to full URLs for browser display
   * Handles different URL formats from server and converts them to displayable URLs
   */
  getFullImageUrl(imageUrl: string): string {
    // Return empty string if no URL provided
    if (!imageUrl) {
      return '';
    }
    
    // Already a full URL - return unchanged
    if (imageUrl.startsWith('http')) {
      return imageUrl; 
    }
    
    // Base64 encoded image - return unchanged
    if (imageUrl.startsWith('data:')) {
      return imageUrl;
    }
    
    // Convert relative path to full URL by adding server base URL
    const baseUrl = 'http://localhost:3000';
    const fullUrl = `${baseUrl}${imageUrl}`;
    
    return fullUrl;
  }

  /**
   * Handle HTTP errors and convert to user-friendly messages
   * Processes different types of HTTP errors and creates meaningful error messages
   */
  private handleError(operation: string, error: HttpErrorResponse) {
    let errorMessage = 'An unknown error occurred';
    
    // Check if error is from client side (network issues, etc.)
    if (error.error instanceof ErrorEvent) {
      // Client-side error (network problem, etc.)
      errorMessage = `Client error in ${operation}: ${error.error.message}`;
    } else {
      // Server-side error (API returned an error)
      if (error.error && error.error.message) {
        // Use server's error message if available
        errorMessage = error.error.message;
      } else {
        // Fallback to HTTP status and message
        errorMessage = `Server error in ${operation}: ${error.status} ${error.message}`;
      }
    }
    
    // Return RxJS error observable for component to handle
    return throwError(() => new Error(errorMessage));
  }
}