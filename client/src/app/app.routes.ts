import { Routes } from '@angular/router';
import { LoginComponent } from './auth/auth/login/login.component';
import { RegisterComponent } from './auth/auth/register/register.component';
import { authGuard } from './auth/auth/auth.guard';
import { CalendarComponent } from './calendar/calendar.component';
import { GalleryComponent } from './gallery/gallery.component';


export const routes: Routes = [ // export const routes
  // Public auth routes
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  
  // Protected routes
  { path: '', redirectTo: '/myCalendar', pathMatch: 'full' },
  { 
    path: 'myCalendar', 
    component: CalendarComponent,
    canActivate: [authGuard]
  },
  { 
    path: 'gallery', 
    component: GalleryComponent,
    canActivate: [authGuard]
  },

  //Wildcard route: catches errors
  { path: '**', redirectTo: '/myCalendar' } 
];
