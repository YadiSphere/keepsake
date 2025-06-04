import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegisterComponent } from './register.component';
import { ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      // adds Modul for Form
      imports: [RegisterComponent, ReactiveFormsModule]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });



  it('should show success message after submitting valid form', () => {
    component.registerForm.setValue({
      username: 'yadigar',
      email: 'yadigar@test.com',
      password: 'test1234'
    });

    component.onSubmit();

    fixture.detectChanges();
    const alert = fixture.debugElement.query(By.css('.alert-success'));
    expect(alert).toBeTruthy();
    expect(alert.nativeElement.textContent).toContain('Registration successful');
  });
});
