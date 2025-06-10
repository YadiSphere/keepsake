import { Routes } from '@angular/router';
import { RegisterComponent } from './register/register.component';
import { CalendarComponent } from './calendar/calendar.component';

export const routes: Routes = [
  { path: 'calendar', component: CalendarComponent },
  { path: 'register', component: RegisterComponent },
  { path: '', redirectTo: '/calendar', pathMatch: 'full' }
];
