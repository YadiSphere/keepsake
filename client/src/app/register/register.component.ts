import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';



@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss'
})
export class RegisterComponent {
  registerForm: FormGroup;
  errorMessage = '';
  successMessage = '';


  constructor(private fb: FormBuilder, private authService: AuthService) {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

   onSubmit() {
      if (this.registerForm.invalid) {
    this.errorMessage = 'Please enter valid data';
    return;
  }
  
    this.authService.register(this.registerForm.value).subscribe({
      next: (res) => {
        this.successMessage = res.message || 'Registration successful, please log in.';
        this.errorMessage = '';
      },
      error: (err: { error: { message: string; }; }) => {
        this.errorMessage = err.error?.message || 'Registration failed.';
        this.successMessage = '';
      }
    });
  }
}