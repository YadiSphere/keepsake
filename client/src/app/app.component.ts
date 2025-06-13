import { Component } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { NgIf } from '@angular/common';
import { HeaderComponent } from './header/header.component';
import { NavbarComponent } from './navbar/navbar.component';
import { FooterComponent } from './footer/footer.component';


@Component({
  selector: 'app-root',
  standalone:true,
  imports: [RouterOutlet, HeaderComponent,
    NavbarComponent,
    FooterComponent,NgIf],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  
})
export class AppComponent {
  title = 'client';
  currentMonth = new Date().toLocaleDateString('de-DE', {
    month: 'long',
    year: 'numeric',
  });

  constructor(public router: Router) {}

  showLayout(): boolean {
    const hiddenRoutes = ['/register', '/login'];
    return !hiddenRoutes.includes(this.router.url);
  }
}

