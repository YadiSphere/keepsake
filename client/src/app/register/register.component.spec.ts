import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegisterComponent } from './register.component';
import { ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service.spec';
import { of, throwError } from 'rxjs';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let mockAuthService: any;

  beforeEach(async () => {
    mockAuthService = {
      register: jasmine.createSpy('register').and.returnValue(of({}))
    };

    await TestBed.configureTestingModule({
      imports: [RegisterComponent, ReactiveFormsModule],
      providers: [{ provide: AuthService, useValue: mockAuthService }]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call AuthService.register on submit', () => {
    component.registerForm.setValue({
      username: 'max',
      email: 'max@example.com',
      password: '123456'
    });

    component.onSubmit();
    expect(mockAuthService.register).toHaveBeenCalled();
  });

  it('should show success message on success', () => {
    component.registerForm.setValue({
      username: 'lou',
      email: 'lou@example.com',
      password: 'miaumiau'
    });

    component.onSubmit();
    expect(component.successMessage).toContain('Registration successful');
  });

  it('should show error on error', () => {
    mockAuthService.register.and.returnValue(
      throwError(() => ({ error: { message: 'Email already exists' } }))
    );

    component.registerForm.setValue({
      username: 'lou',
      email: 'lou@example.com',
      password: 'miau'
    });

    component.onSubmit();
    expect(component.errorMessage).toContain('Email already exists');
  });
});
