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
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  
  // Form fields connected with ngModel in template
  email = '';
  password = '';
  
  // UI state variables
  isLoading = false;    // Shows loading spinner when true
  errorMessage = '';    // Contains error text to show user

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  /**
   * Main login method called when user clicks login button
   */
  onLogin(): void {
    // First check: make sure both fields are filled
    if (!this.email || !this.password) {
      this.errorMessage = 'Please fill all fields';
      return;  // Stop here if validation fails
    }

    // Prepare UI for login process
    this.isLoading = true;
    this.errorMessage = '';  // Clear any old error messages

    // Call authentication service with user credentials
    this.authService.login({ email: this.email, password: this.password }).subscribe({
      // Success case: login worked
      next: (response) => {
        console.log('Login successful:', response);
        this.router.navigate(['/myCalendar']);  // Go to calendar page
      },
      // Error case: login failed
      error: (error) => {
        console.error('Login error:', error);
        // Get error message from server or use default
        this.errorMessage = error.error?.message || 'Login failed';
        this.isLoading = false;  // Stop loading spinner
      }
    });
  }
}