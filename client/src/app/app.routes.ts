import { Routes } from '@angular/router';
import { RegisterComponent } from './register/register.component';
import { CalendarComponent } from './calendar/calendar.component';

export const routes: Routes = [
  { path: 'register', component: RegisterComponent },
  { path: '', redirectTo: 'register', pathMatch: 'full' },


   { path: 'calendar', component: CalendarComponent },
  { path: '**', redirectTo: 'calendar' } // Fallback 

];