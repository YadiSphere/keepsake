/**
 * ===========================================================================
 * LoginComponent - Authentication Component
 * ============================================================================
 * 
 * User enters email and password, clicks login button.
 * If fields are empty → shows error message
 * If login successful → goes to calendar page
 * If login fails → shows error message
 * 
 * Needs: AuthService, Router
 */

import { Component } from '@angular/core';
// CommonModule for basic Angular directives like *ngIf, *ngFor
import { CommonModule } from '@angular/common';
// FormsModule for template-driven forms and ngModel
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

// Component definition with decorator
@Component({
  selector: 'app-login',              // HTML tag to use this component
  standalone: true,                   // Standalone component (Angular 14+) 
  imports: [CommonModule, FormsModule, RouterModule], // Required modules for this component
  templateUrl: './login.component.html',              // Path to HTML template file
  styleUrls: ['./login.component.scss']               // Path to SCSS file
})
export class LoginComponent {
  
  // Form fields - connected with ngModel in template
  email = '';       // Stores the user's email input
  password = '';    // Stores the user's password input
  
  // UI state variables
  isLoading = false;    // Shows loading spinner when true
  errorMessage = '';    // Contains error text to show user

  // Constructor - gets services we need through dependency injection
  constructor(
    private authService: AuthService,  // Service for authentication operations
    private router: Router            // Angular router for navigation
  ) {}

  // Main login method - called when user clicks login button
  onLogin(): void {
    // First check: make sure both fields are filled
    if (!this.email || !this.password) {
      this.errorMessage = 'Please fill all fields';  // Show error message
      return;  // Stop here if validation fails
    }

    // Prepare UI for login process
    this.isLoading = true;      // Show loading spinner
    this.errorMessage = '';     // Clear any old error messages

    // Call authentication service with user credentials
    this.authService.login({ email: this.email, password: this.password }).subscribe({
      // Success case: login worked
      next: (response) => {
        console.log('Login successful:', response);  // Log for debugging
        this.router.navigate(['/myCalendar']);       // Go to calendar page
      },
      // Error case: login failed
      error: (error) => {
        console.error('Login error:', error);        // Log error for debugging
        // Get error message from server or use default
        this.errorMessage = error.error?.message || 'Login failed';
        this.isLoading = false;  // Stop loading spinner
      }
    });
  }
}