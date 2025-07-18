/**
 * ===========================================================================
 * GalleryComponent - Photo and Text Gallery for Calendar Dates
 * ============================================================================
 * 
 * User can add photos and text for each calendar date.
 * Shows existing content when date is selected.
 * Handles image uploads, text editing, and deleting items.
 * Saves changes automatically to server.
 * 
 * Needs: CalendarDataService, ApiService, Bootstrap Modal for delete confirmation
 */

import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CalendarDataService } from '../services/calendar-data.service';
import { ApiService } from '../services/api.service';
import { GalleryItem } from '../models/gallery.models';

// Bootstrap Modal Interface
declare var bootstrap: any;

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gallery.component.html',
  styleUrls: ['./gallery.component.scss']
})
export class GalleryComponent implements OnInit {
  
  // Input from parent component (calendar date)
  @Input() calendarDate?: string;
  
  // Input from parent component (existing gallery items)
  @Input() existingItems: GalleryItem[] = [];
  
  // Output to parent component when items change
  @Output() itemsChanged = new EventEmitter<GalleryItem[]>();

  // Main data array for gallery items
  galleryItems: GalleryItem[] = [];
  
  // Track which items have unsaved text changes
  private pendingChanges = new Set<string>();
  
  // UI state variables
  isSaving = false;              // Shows saving indicator
  lastSaveTime: Date | null = null;  // When last save happened
  errorMessage: string | null = null;    // Error message to show user
  successMessage: string | null = null;  // Success message to show user
  isUploading = false;          // Shows upload indicator

  // Delete modal properties
  itemToDeleteId: string = '';  // Which item is being deleted
  private deleteModal: any;     // Bootstrap modal instance

  constructor(
    private calendarDataService: CalendarDataService,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.initializeModal();
    this.loadItems();
  }

  /**
   * Set up Bootstrap modal for delete confirmation
   */
  private initializeModal() {
    // Wait for DOM to be ready before initializing modal
    setTimeout(() => {
      const modalElement = document.getElementById('deleteConfirmModal');
      if (modalElement) {
        this.deleteModal = new bootstrap.Modal(modalElement);
      }
    }, 100);
  }

  /**
   * Load gallery items from different sources with fallback priority
   */
  private loadItems() {
    if (this.existingItems.length > 0) {
      // Use items from parent component (highest priority)
      this.galleryItems = [...this.existingItems];
    } else {
      if (this.calendarDate) {
        // Try to get items from data service
        const serviceItems = this.calendarDataService.getGalleryData(this.calendarDate);
        if (serviceItems.length > 0) {
          this.galleryItems = [...serviceItems];
        } else {
          // No existing data found, create example item
          this.initializeExampleItems();
        }
      } else {
        // No date available, create example item
        this.initializeExampleItems();
      }
    }
  }

  /**
   * Create a default example item when no data exists
   */
  private initializeExampleItems() {
    this.galleryItems = [
      {
        id: `temp-${Date.now()}`,
        image: null,
        text: 'You can enter your text for this calendar day here. Describe events, notes or important information.',
        date: this.calendarDate || '',
        photos: []
      }
    ];
  }

  /**
   * Add new empty gallery item to the collection
   */
  addGalleryItem() {
    // Create unique temporary ID until server assigns real ID
    const newId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
    
    const newItem: GalleryItem = {
      id: newId,
      image: null,
      text: '',
      date: this.calendarDate || '',
      photos: []
    };
    
    this.galleryItems.push(newItem);
    this.emitChanges();
  }

  /**
   * Show delete confirmation modal
   */
  showDeleteConfirmation(id: string) {
    this.itemToDeleteId = id;
    
    if (this.deleteModal) {
      this.deleteModal.show();
    } else {
      // Fallback if modal not available
      if (confirm('Do you really want to delete this entry?')) {
        this.confirmDelete();
      }
    }
  }

  /**
   * Delete item after user confirms
   */
  confirmDelete() {
    if (this.itemToDeleteId) {
      this.galleryItems = this.galleryItems.filter(item => item.id !== this.itemToDeleteId);
      this.showSuccess('Entry deleted successfully!');
      this.emitChanges();
    }
    
    // Close modal
    if (this.deleteModal) {
      this.deleteModal.hide();
    }
    this.itemToDeleteId = '';
  }

  /**
   * Handle image file upload with validation
   */
  onImageUpload(event: Event, itemId: string) {
    const input = event.target as HTMLInputElement;
    if (!input.files || !input.files[0]) return;

    const file = input.files[0];
    
    // Validate file before processing
    if (!this.validateFile(file)) return;
    
    // Find the target gallery item
    const item = this.galleryItems.find(item => item.id === itemId);
    if (!item) {
      this.showError('Gallery item not found');
      return;
    }
    
    // Check if item needs to be saved first (temp IDs can't upload photos)
    if (item.id.startsWith('temp-')) {
      this.saveItemAndUploadPhoto(item, file);
    } else {
      this.uploadPhotoToServer(item, file);
    }
  }

  /**
   * Check if uploaded file is valid
   */
  private validateFile(file: File): boolean {
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      alert('The file is too large. Please select an image smaller than 10MB.');
      return false;
    }
    
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file.');
      return false;
    }
    
    return true;
  }

  /**
   * Save item first, then upload photo - required for temp ID handling
   */
  private saveItemAndUploadPhoto(item: GalleryItem, file: File) {
    if (!this.calendarDate) {
      this.showError('No calendar date set');
      return;
    }
    
    this.isSaving = true;
    
    // Save all items to convert temp IDs to real server IDs
    this.calendarDataService.updateGalleryData(this.calendarDate, this.galleryItems)
      .subscribe({
        next: (success) => {
          this.isSaving = false;
          if (success) {
            // Refresh data to get real IDs from server
            const freshItems = this.calendarDataService.getGalleryData(this.calendarDate!);
            this.galleryItems = [...freshItems];
            
            // Find the saved item by matching text content
            const updatedItem = this.galleryItems.find(freshItem => 
              freshItem.text === item.text && 
              !freshItem.id.startsWith('temp-')
            );
            
            if (updatedItem) {
              // Now upload photo with real server ID
              this.uploadPhotoToServer(updatedItem, file);
            } else {
              this.showError('Could not find saved item for photo upload');
            }
          }
        },
        error: (error) => {
          this.isSaving = false;
          this.showError(`Error saving item: ${error.message}`);
        }
      });
  }

  /**
   * Upload photo to server and update gallery item
   */
  private uploadPhotoToServer(item: GalleryItem, file: File) {
    if (item.id.startsWith('temp-')) {
      this.showError('Cannot upload photo: Item does not have real server ID');
      return;
    }
    
    this.isUploading = true;
    this.errorMessage = null;
    
    // Call API service to upload photo file
    this.apiService.addPhoto(item.id, file, 'Uploaded photo')
      .subscribe({
        next: (photoResponse) => {
          this.isUploading = false;
          
          // Initialize photos array if it doesn't exist
          if (!item.photos) item.photos = [];
          
          // Create photo object from server response
          const newPhoto = {
            id: photoResponse.id,
            imageUrl: photoResponse.imageUrl
          };
          
          // Add to photos collection
          item.photos.push(newPhoto);
          
          // Set as main image if no main image exists yet
          if (!item.image) {
            item.image = photoResponse.imageUrl;
          }
          
          // Update parent component with changes
          this.emitChanges();
        },
        error: (error) => {
          this.isUploading = false;
          this.showError(`Photo upload failed: ${error.message}`);
        }
      });
  }

  /**
   * Handle text input changes without immediate saving
   */
  onTextInput(itemId: string, text: string) {
    const item = this.galleryItems.find(item => item.id === itemId);
    if (item) {
      item.text = text;
      // Track that this item has unsaved changes
      this.pendingChanges.add(itemId);
    }
  }

  /**
   * Save text changes when user leaves text field
   */
  onTextBlur(itemId: string) {
    if (this.pendingChanges.has(itemId)) {
      // Remove from pending changes and save
      this.pendingChanges.delete(itemId);
      this.emitChanges();
    }
  }

  /**
   * Remove main image from gallery item
   */
  removeImage(itemId: string) {
    const item = this.galleryItems.find(item => item.id === itemId);
    if (item) {
      item.image = null;
      this.emitChanges();
    }
  }

  /**
   * Track function for ngFor to improve performance
   */
  trackByFn(_index: number, item: GalleryItem): string {
    return item.id;
  }

  /**
   * Save changes to server and notify parent component
   */
  private emitChanges() {
    if (!this.calendarDate) {
      return;
    }
    
    this.isSaving = true;
    this.errorMessage = null;
    
    // Save data to server via service
    this.calendarDataService.updateGalleryData(this.calendarDate, this.galleryItems)
      .subscribe({
        next: (success) => {
          this.isSaving = false;
          if (success) {
            this.lastSaveTime = new Date();
            // Refresh local data to sync with server
            this.refreshFromService();
          }
        },
        error: (error) => {
          this.isSaving = false;
          this.showError(`Save error: ${error.message}`);
        }
      });
    
    // Notify parent component immediately (don't wait for server response)
    this.itemsChanged.emit([...this.galleryItems]);
  }

  /**
   * Get fresh data from service to ensure sync with server
   */
  private refreshFromService() {
    if (this.calendarDate) {
      const freshData = this.calendarDataService.getGalleryData(this.calendarDate);
      if (freshData.length > 0) {
        // Update local data with server data (includes real IDs)
        this.galleryItems = [...freshData];
      }
    }
  }

  /**
   *  Show success message to user with auto-hide
   */
  private showSuccess(message: string) {
    this.successMessage = message;
    // Auto-hide success message after 4 seconds
    setTimeout(() => {
      this.successMessage = null;
    }, 4000);
  }

  /**
   * Show error message to user with auto-hide
   */
  private showError(message: string) {
    this.errorMessage = message;
    this.successMessage = null;
    // Auto-hide error message after 5 seconds
    setTimeout(() => {
      this.errorMessage = null;
    }, 5000);
  }

  /**
   * Convert image URLs to full URLs for proper display
   */
  getImageUrl(imageUrl: string): string {
    if (!imageUrl) return '';

    // Base64 images are already complete URLs
    if (imageUrl.startsWith('data:')) {
      return imageUrl;
    }

    // Full HTTP URLs don't need modification
    if (imageUrl.startsWith('http')) {
      return imageUrl;
    }

    // Convert relative paths to full URLs with localhost base
    if (imageUrl.startsWith('/')) {
      return `http://localhost:3000${imageUrl}`;
    }

    return `http://localhost:3000/${imageUrl}`;
  }
}