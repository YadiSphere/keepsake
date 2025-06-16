import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { importProvidersFrom } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { routes } from './app.routes';

// HTTP-enabled app configuration
export const appConfig = {
  providers: [
    provideHttpClient(),  // Essential for HTTP backend communication
    provideRouter(routes),
    importProvidersFrom(ReactiveFormsModule)
  ]
};