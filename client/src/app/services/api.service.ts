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
import { AuthService } from './auth.service'; // ADDED

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(
    private http: HttpClient,
    private authService: AuthService // ADDED: Inject auth service
  ) {
    this.logDebug('API Service initialized', { apiUrl: this.apiUrl });
  }

  // ADDED: Get headers with authentication token
  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = this.authService.getToken();
    
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    });

    return { headers };
  }

  /**
   * GET /api/gallery/dates
   */
  getAllDatesWithData(): Observable<string[]> {
    this.logDebug('API: Getting all dates with data');
    
    return this.http.get<ApiResponse<string[]>>(
      `${this.apiUrl}/gallery/dates`,
      this.getAuthHeaders() // UPDATED: Use auth headers
    ).pipe(
      map(response => {
        this.logDebug('API: getAllDatesWithData success', { 
          count: response.data?.length || 0 
        });
        return response.data || [];
      }),
      catchError(error => this.handleError('getAllDatesWithData', error))
    );
  }

  /**
   * GET /api/gallery/date/:date
   */
  getGalleryByDate(date: string): Observable<GalleryByDateResponse> {
    this.logDebug('API: Getting gallery for date', { date });
    
    return this.http.get<ApiResponse<GalleryByDateResponse>>(
      `${this.apiUrl}/gallery/date/${date}`,
      this.getAuthHeaders() // UPDATED: Use auth headers
    ).pipe(
      map(response => {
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
   */
  createEntry(date: string, request: CreateEntryRequest): Observable<GalleryItem> {
    this.logDebug('API: Creating entry', { date, hasText: !!request.text, hasImage: !!request.image });
    
    return this.http.post<ApiResponse<GalleryItem>>(
      `${this.apiUrl}/gallery/date/${date}`, 
      request, 
      this.getAuthHeaders() // UPDATED: Use auth headers
    ).pipe(
      map(response => {
        this.logDebug('API: createEntry success', { 
          date, 
          entryId: response.data?.id 
        });
        return response.data!;
      }),
      catchError(error => this.handleError('createEntry', error))
    );
  }

  /**
   * PUT /api/gallery/entry/:id
   */
  updateEntry(id: string, request: UpdateEntryRequest): Observable<GalleryItem> {
    this.logDebug('API: Updating entry', { id });
    
    return this.http.put<ApiResponse<GalleryItem>>(
      `${this.apiUrl}/gallery/entry/${id}`, 
      request, 
      this.getAuthHeaders() // UPDATED: Use auth headers
    ).pipe(
      map(response => {
        this.logDebug('API: updateEntry success', { id });
        return response.data!;
      }),
      catchError(error => this.handleError('updateEntry', error))
    );
  }

  /**
   * DELETE /api/gallery/entry/:id
   */
  deleteEntry(id: string): Observable<void> {
    this.logDebug('API: Deleting entry', { id });
    
    return this.http.delete<ApiResponse<void>>(
      `${this.apiUrl}/gallery/entry/${id}`,
      this.getAuthHeaders() // UPDATED: Use auth headers
    ).pipe(
      map(() => {
        this.logDebug('API: deleteEntry success', { id });
        return void 0;
      }),
      catchError(error => this.handleError('deleteEntry', error))
    );
  }

  /**
   * POST /api/gallery/entry/:entryId/photo
   */
  addPhoto(entryId: string, file: File, caption?: string): Observable<AddPhotoResponse> {
    this.logDebug('API: Adding photo', { 
      entryId, 
      fileName: file.name, 
      fileSize: file.size,
      url: `${this.apiUrl}/gallery/entry/${entryId}/photo`
    });
    
    const formData = new FormData();
    formData.append('image', file);  // Backend expects 'image' field
    if (caption) {
      formData.append('caption', caption);
    }

    // UPDATED: Use auth headers for file upload (without Content-Type for FormData)
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      ...(token && { 'Authorization': `Bearer ${token}` })
    });

    return this.http.post<{success: boolean, data: AddPhotoResponse, message: string}>(
      `${this.apiUrl}/gallery/entry/${entryId}/photo`, 
      formData,
      { headers } // Use auth headers for FormData
    ).pipe(
      map(response => {
        this.logDebug('API: addPhoto success', { 
          entryId, 
          photoId: response.data?.id,
          imageUrl: response.data?.imageUrl
        });
        
        if (!response.success || !response.data) {
          throw new Error(response.message || 'Photo upload failed');
        }
        
        return response.data;
      }),
      catchError(error => this.handleError('addPhoto', error))
    );
  }

  /**
   * Get full URL for uploaded photo 
   */
  getFullImageUrl(imageUrl: string): string {
    if (!imageUrl) {
      return '';
    }
    
    if (imageUrl.startsWith('http')) {
      return imageUrl; 
    }
    
    if (imageUrl.startsWith('data:')) {
      return imageUrl; // Base64 image
    }
    
    // Use hardcoded backend URL since environment.apiUrl is empty
    const baseUrl = 'http://localhost:3000'; // Direct to backend server
    const fullUrl = `${baseUrl}${imageUrl}`;
    
    console.log('[API] URL Generation (FIXED):', {
      environment_apiUrl: environment.apiUrl,
      baseUrl_hardcoded: baseUrl,
      imageUrl: imageUrl,
      finalUrl: fullUrl
    });
    
    return fullUrl;
  }

  /**
   * Get API URL (for debugging)
   */
  getApiUrl(): string {
    return this.apiUrl;
  }

  /**
   * Handle HTTP errors
   */
  private handleError(operation: string, error: HttpErrorResponse) {
    let errorMessage = 'An unknown error occurred';
    
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Client error in ${operation}: ${error.error.message}`;
    } else {
      if (error.error && error.error.message) {
        errorMessage = error.error.message;
      } else {
        errorMessage = `Server error in ${operation}: ${error.status} ${error.message}`;
      }
    }
    
    this.logDebug('API Error', { 
      operation, 
      errorMessage, 
      status: error.status,
      url: error.url 
    });
    
    return throwError(() => new Error(errorMessage));
  }

  /**
   * Debug logging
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