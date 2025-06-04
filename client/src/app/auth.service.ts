import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:3000/auth/register'; // Backendendpoint

  constructor(private http: HttpClient) {}

  register(data: { username: string, email: string, password: string }): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }
}
