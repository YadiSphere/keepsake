/**
 * ===========================================================================
 * AuthService - Authentication and User Management Service
 * ============================================================================
 * 
 * Handles user authentication (login, logout, registration).
 * Manages JWT tokens in browser localStorage.
 * Provides user session management and account operations.
 * Handles browser vs server-side rendering differences.
 * Stores user data locally for quick access.
 * 
 * Needs: HttpClient for API calls, PLATFORM_ID for SSR support
 */

import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';  // Angular HTTP client for API requests
import { Observable } from 'rxjs';  // RxJS for reactive programming
import { tap } from 'rxjs/operators';  // RxJS operator for side effects
import { isPlatformBrowser } from '@angular/common';  // Check if running in browser vs server

@Injectable({
  providedIn: 'root'  // Available throughout the entire app
})
export class AuthService {
  // Base URL for all authentication API requests
  private apiUrl = 'http://localhost:3000/api/auth';

  // Constructor - gets services we need through dependency injection
  constructor(
    private http: HttpClient,        // Angular HTTP client for making requests
    @Inject(PLATFORM_ID) private platformId: Object  // Platform check for SSR compatibility
  ) {}

  /**
   * Check if code is running in browser (not on server)
   * Important for localStorage access which doesn't exist on server
   */
  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  /**
   * Register new user account
   * Makes POST request to server with user registration data
   */
  register(userData: { username: string, email: string, password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/registration`, userData);
  }

  /**
   * Login user with email and password
   * Makes POST request and stores returned token and user data in localStorage
   */
  login(credentials: { email: string, password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, credentials)
      .pipe(
        tap(response => {
          // Only access localStorage in browser environment
          if (this.isBrowser()) {
            // Store JWT token for future authenticated requests
            localStorage.setItem('token', (response as any).token);
            // Store user data for quick access without additional API calls
            localStorage.setItem('user', JSON.stringify((response as any).user));
          }
        })
      );
  }

  /**
   * Logout user and clear stored authentication data
   * Removes token and user data from localStorage
   */
  logout(): void {
    // Only access localStorage in browser environment
    if (this.isBrowser()) {
      localStorage.removeItem('token');  // Remove authentication token
      localStorage.removeItem('user');   // Remove stored user data
    }
  }

  /**
   * Check if user is currently logged in
   * Returns true if valid token exists in localStorage
   */
  isLoggedIn(): boolean {
    // Check browser environment and token existence
    return this.isBrowser() && !!localStorage.getItem('token');
  }

  /**
   * Get current authentication token
   * Returns JWT token from localStorage or null if not logged in
   */
  getToken(): string | null {
    // Return token only in browser environment
    return this.isBrowser() ? localStorage.getItem('token') : null;
  }

  /**
   * Get current logged-in user data
   * Returns user object from localStorage or null if not logged in
   */
  getCurrentUser(): any {
    // Return null if not in browser environment
    if (!this.isBrowser()) return null;
    
    // Get user data string from localStorage
    const userStr = localStorage.getItem('user');
    // Parse JSON string to object, or return null if no data
    return userStr ? JSON.parse(userStr) : null;
  }

  /**
   * Delete user account permanently
   * Makes DELETE request to server and automatically logs out user
   */
  deleteAccount(): Observable<any> {
    // Create headers with authentication token for authorized request
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.getToken()}`  // Add JWT token to request
    });
    
    return this.http.delete(`${this.apiUrl}/account`, { headers })
      .pipe(
        tap(() => {
          // Automatically log out user after successful account deletion
          this.logout();
        })
      );
  }
}