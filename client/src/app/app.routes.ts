import { Routes } from '@angular/router';
import { CalendarComponent } from './calendar/calendar.component';
import { GalleryComponent } from './gallery/gallery.component';

export const routes: Routes = [
  { path: '', redirectTo: '/myCalendar', pathMatch: 'full' },
  { path: 'myCalendar', component: CalendarComponent },
  { path: 'gallery', component: GalleryComponent },
  { path: '**', redirectTo: '/myCalendar' }
];