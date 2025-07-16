/**
 * Register Component
 * 
 * User enters username, email and password, clicks register button.
 * If fields are empty → shows error message
 * If registration successful → shows success message, then goes to login page
 * If registration fails → shows error message
 * 
 * Needs: AuthService, Router
 */

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
// Router for navigation between pages, RouterModule for routing directives
import { Router, RouterModule } from '@angular/router';
// Custom authentication service for registration logic
import { AuthService } from '../../../services/auth.service';

// Component definition with decorator
@Component({
  selector: 'app-register',           // HTML tag to use this component
  standalone: true,                   // Standalone component (Angular 14+) - no NgModule needed
  imports: [CommonModule, FormsModule, RouterModule], // Required modules for this component
  templateUrl: './register.component.html',           // Path to HTML template file
  styleUrls: ['./register.component.scss']            // Path to SCSS file
})
export class RegisterComponent {
  
  // Form fields - connected with ngModel in template
  username = '';    // Stores the user's username input
  email = '';       // Stores the user's email input
  password = '';    // Stores the user's password input
  
  // UI state variables
  isLoading = false;      // Controls loading spinner - false = no loading, true = show spinner
  errorMessage = '';      // Contains error text to show user
  successMessage = '';    // Contains success text to show user after registration

  // Constructor - gets services we need through dependency injection
  constructor(
    private authService: AuthService,  // Service for authentication operations
    private router: Router            // Angular router for navigation
  ) {}

  // Main registration method - called when user clicks register button
  onRegister(): void {
    // First check: make sure all fields are filled
    if (!this.username || !this.email || !this.password) {
      this.errorMessage = 'Please fill all fields';  // Show error message
      return;  // Stop here if validation fails
    }

    // Prepare UI for registration process
    this.isLoading = true;        // Show loading spinner
    this.errorMessage = '';       // Clear any old error messages
    this.successMessage = '';     // Clear any old success messages

    // Call authentication service with user registration data
    this.authService.register({ 
      username: this.username, 
      email: this.email, 
      password: this.password 
    }).subscribe({
      // Success case: registration worked
      next: (response) => {
        console.log('Registration successful:', response);  // Log for debugging
        // Show success message from server or default message
        this.successMessage = response.message || 'Registration successful!';
        // Wait 2 seconds, then redirect to login page
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      // Error case: registration failed
      error: (error) => {
        console.error('Registration error:', error);        // Log error for debugging
        // Get error message from server or use default
        this.errorMessage = error.error?.message || 'Registration failed';
        this.isLoading = false;  // Stop loading spinner
      }
    });
  }
}