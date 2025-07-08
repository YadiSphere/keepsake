import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  
  confirmDelete = false;
  errorMessage = '';
  
  constructor(
    public authService: AuthService,
    private router: Router
  ) {}

  /**
   * Logout user and redirect to login page
   */
  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  /**
   * Show the Delete Account Modal and reset confirmation
   */
  showDeleteAccountModal(): void {
    this.confirmDelete = false;
    const modal = new (window as any).bootstrap.Modal(document.getElementById('deleteAccountModal'));
    modal.show();
  }

  /**
   * Show the Confirmation Modal (second step)
   */
  showConfirmDeleteModal(): void {
    // Close the first modal
    const deleteModal = (window as any).bootstrap.Modal.getInstance(document.getElementById('deleteAccountModal'));
    if (deleteModal) {
      deleteModal.hide();
    }
    
    // Add a small delay to ensure the first modal is fully closed
    setTimeout(() => {
      const confirmModal = new (window as any).bootstrap.Modal(document.getElementById('confirmDeleteModal'));
      confirmModal.show();
    }, 300);
  }

  /**
   * Delete the user account
   */
  deleteAccount(): void {
    // Close the confirmation modal
    const confirmModal = (window as any).bootstrap.Modal.getInstance(document.getElementById('confirmDeleteModal'));
    if (confirmModal) {
      confirmModal.hide();
    }
    
    // Call the delete service
    this.authService.deleteAccount().subscribe({
      next: () => {
        // Account successfully deleted
        this.showSuccessModal();
      },
      error: (error) => {
        // Handle error
        this.errorMessage = error.message || 'An unexpected error occurred while deleting your account.';
        this.showErrorModal();
      }
    });
  }

  /**
   * Show Success Modal after successful account deletion
   */
  showSuccessModal(): void {
    const modal = new (window as any).bootstrap.Modal(document.getElementById('successModal'), {
      backdrop: 'static',
      keyboard: false
    });
    modal.show();
  }

  /**
   * Close Success Modal and redirect to login
   */
  closeSuccessModal(): void {
    const modal = (window as any).bootstrap.Modal.getInstance(document.getElementById('successModal'));
    if (modal) {
      modal.hide();
    }
    
    // Redirect to login page
    setTimeout(() => {
      this.router.navigate(['/login']);
    }, 300);
  }

  /**
   * Show Error Modal when account deletion fails
   */
  showErrorModal(): void {
    const modal = new (window as any).bootstrap.Modal(document.getElementById('errorModal'));
    modal.show();
  }

}