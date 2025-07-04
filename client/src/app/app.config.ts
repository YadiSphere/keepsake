import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { importProvidersFrom } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { routes } from './app.routes';

/**
 * App Configuration
 * 
 * Main application configuration with essential providers.
 * Sets up HTTP client, routing, and reactive forms for the entire app.
 * 
 * Providers:
 * - HttpClient: Enables API communication with backend (now with fetch API)
 * - Router: Handles navigation and route management
 * - ReactiveFormsModule: Enables reactive form functionality
 */

// HTTP-enabled app configuration
export const appConfig = {
  providers: [
    provideHttpClient(withFetch()),  // Essential for HTTP backend communication with modern fetch API
    provideRouter(routes), // Routing configuration
    importProvidersFrom(ReactiveFormsModule) // Reactive forms support
  ]
};