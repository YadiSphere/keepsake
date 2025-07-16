/**
 * =======================================================================
 * Auth Guard
 * =======================================================================
 * 
 * Checks if user is logged in before allowing access to protected routes.
 * If logged in → user can access the page
 * If not logged in → redirects to login page
 * 
 * Needs: AuthService, Router
 */

import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

// Route guard function that protects pages from unauthorized access
export const authGuard = () => {
  // Get AuthService to check if user is logged in
  const authService = inject(AuthService);
  // Get Router to redirect user if not logged in
  const router = inject(Router);

  // Check if user has valid authentication
  if (authService.isLoggedIn()) {
    return true;  // Allow access to the route
  }

  // User is not logged in, redirect to login page
  router.navigate(['/login']);
  return false;  // Tell Angular: "Don't let user go to the page they wanted"
};