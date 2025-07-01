import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CalendarDataService } from '../services/calendar-data.service';
import { ApiService } from '../services/api.service';
import { GalleryItem } from '../models/gallery.models';

//Bootstrap Modal Interface
declare var bootstrap: any;

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gallery.component.html',
  styleUrls: ['./gallery.component.scss']
})
export class GalleryComponent implements OnInit {
  @Input() calendarDate?: string;
  @Input() existingItems: GalleryItem[] = [];
  @Output() itemsChanged = new EventEmitter<GalleryItem[]>();

  galleryItems: GalleryItem[] = [];
  private readonly debugMode = this.isDebugMode();
  private pendingChanges = new Set<string>();
  
  // Status tracking for HTTP operations
  isSaving = false;
  lastSaveTime: Date | null = null;
  errorMessage: string | null = null;
  isUploading = false;

  //Modal property for ID
  itemToDeleteId: string = '';
  // Bootstrap Modal Instance
  private deleteModal: any;

  constructor(
    private calendarDataService: CalendarDataService,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.logDebug('=== GALLERY DEBUG ===');
    this.logDebug('Date clicked:', this.calendarDate);
    this.logDebug('existingItems:', this.sanitizeDebugData({ 
      length: this.existingItems.length,
      items: this.existingItems
    }));

    //Initialize bootstrap Modal
    this.initializeModal();

    // Load existing items or initialize example items
    if (this.existingItems.length > 0) {
      this.galleryItems = [...this.existingItems];
      this.logDebug('Using existing items:', { count: this.existingItems.length });
    } else {
      // Check service for data
      if (this.calendarDate) {
        const serviceItems = this.calendarDataService.getGalleryData(this.calendarDate);
        if (serviceItems.length > 0) {
          this.galleryItems = [...serviceItems];
          this.logDebug('Loaded from service:', { count: serviceItems.length });
        } else {
          this.initializeExampleItems();
          this.logDebug('Initialized example items');
        }
      } else {
        this.initializeExampleItems();
      }
    }
    
    this.logDebug('Final galleryItems:', this.sanitizeDebugData({
      length: this.galleryItems.length,
      items: this.galleryItems
    }));
  }

  // Initialize Bootstrap Modal
  private initializeModal() {
    setTimeout(() => {
      const modalElement = document.getElementById('deleteConfirmModal');
      if (modalElement) {
        this.deleteModal = new bootstrap.Modal(modalElement);
      }
    }, 100);
  }

  private initializeExampleItems() {
    this.galleryItems = [
      {
        id: `temp-${Date.now()}`, // Temporary ID, will be replaced by backend
        image: null,
        text: 'You can enter your text for this calendar day here. Describe events, notes or important information.',
        date: this.calendarDate || '',
        photos: []
      }
    ];
  }

  addGalleryItem() {
    const newId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const newItem: GalleryItem = {
      id: newId,
      image: null,
      text: '',
      date: this.calendarDate || '',
      photos: []
    };
    
    this.galleryItems.push(newItem);
    this.logDebug('Added new gallery item:', { id: newId, totalItems: this.galleryItems.length });
    
    this.emitChanges();
  }

  // Show Bootstrap Modal
  showDeleteConfirmation(id: string) {
    this.itemToDeleteId = id;
    
    if (this.deleteModal) {
      this.deleteModal.show();
    } else {
      // Fallback to browser confirm
      if (confirm('Do you really want to delete this entry?')) {
        this.confirmDelete();
      }
    }
    
    this.logDebug('Delete confirmation shown for item:', { id });
  }

  // Confirm delete from modal
  confirmDelete() {
    if (this.itemToDeleteId) {
      const itemsBefore = this.galleryItems.length;
      this.galleryItems = this.galleryItems.filter(item => item.id !== this.itemToDeleteId);
      
      this.logDebug('Deleted item:', { 
        deletedId: this.itemToDeleteId, 
        itemsBefore, 
        itemsAfter: this.galleryItems.length 
      });
      
      this.emitChanges();
    }
    
    // Close modal and reset
    if (this.deleteModal) {
      this.deleteModal.hide();
    }
    this.itemToDeleteId = '';
  }

 

  // Upload Image
  onImageUpload(event: Event, itemId: string) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Validate file size
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        alert('The file is too large. Please select an image smaller than 10MB.');
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file.');
        return;
      }
      
      this.logDebug('Image upload started:', { 
        itemId, 
        fileName: file.name, 
        fileSize: `${(file.size / 1024).toFixed(2)} KB`,
        fileType: file.type 
      });
      
      // Find the item to upload to
      const item = this.galleryItems.find(item => item.id === itemId);
      if (!item) {
        this.showError('Gallery item not found');
        return;
      }
      
      // Check if this item has a real server ID (not temp)
      if (item.id.startsWith('temp-')) {
        this.logDebug('Item has temp ID, saving first to get real ID:', { itemId });
        
        // Save the item first to get a real server ID
        this.saveItemAndUploadPhoto(item, file);
      } else {
        // Item already has real server ID, upload directly
        this.logDebug('Item has real ID, uploading photo directly:', { itemId: item.id });
        this.uploadPhotoToServer(item, file);
      }
    }
  }

  /**
   * Save item to server first, then upload photo with real ID
   */
  private saveItemAndUploadPhoto(item: GalleryItem, file: File) {
    if (!this.calendarDate) {
      this.showError('No calendar date set');
      return;
    }
    
    this.logDebug('Saving item to get real ID before photo upload:', { tempId: item.id });
    this.isSaving = true;
    
    this.calendarDataService.updateGalleryData(this.calendarDate, this.galleryItems)
      .subscribe({
        next: (success) => {
          this.isSaving = false;
          if (success) {
            this.logDebug('Item saved, refreshing to get real IDs...');
            
            // Get fresh data with real server IDs
            const freshItems = this.calendarDataService.getGalleryData(this.calendarDate!);
            
            // Update local items with real IDs
            this.galleryItems = [...freshItems];
            
            // Find the item by text content (since ID changed)
            const updatedItem = this.galleryItems.find(freshItem => 
              freshItem.text === item.text && 
              !freshItem.id.startsWith('temp-')
            );
            
            if (updatedItem) {
              this.logDebug('Found item with real ID, uploading photo:', { 
                oldId: item.id, 
                newId: updatedItem.id 
              });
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
   * Upload photo to server using real entry ID
   */
  private uploadPhotoToServer(item: GalleryItem, file: File) {
    if (item.id.startsWith('temp-')) {
      this.showError('Cannot upload photo: Item does not have real server ID');
      return;
    }
    
    this.logDebug('Starting photo upload to server:', { 
      entryId: item.id,
      fileName: file.name,
      fileSize: file.size
    });
    
    this.isUploading = true;
    this.errorMessage = null;
    
    this.apiService.addPhoto(item.id, file, 'Uploaded photo')
      .subscribe({
        next: (photoResponse) => {
          this.isUploading = false;
          this.logDebug('Photo uploaded successfully:', photoResponse);
          
          // Update item with photo data
          if (!item.photos) item.photos = [];
          
          const newPhoto = {
            id: photoResponse.id,
            imageUrl: photoResponse.imageUrl,
            caption: photoResponse.caption || ''
          };
          
          item.photos.push(newPhoto);
          
          // Set as main image if first photo
          if (!item.image) {
            item.image = photoResponse.imageUrl;
          }
          
          this.logDebug('Photo added to gallery item:', { 
            entryId: item.id,
            photoId: photoResponse.id,
            totalPhotos: item.photos.length
          });
          
          // Refresh the gallery
          this.emitChanges();
        },
        error: (error) => {
          this.isUploading = false;
          this.logDebug('Photo upload failed:', { 
            entryId: item.id,
            error: error.message 
          });
          this.showError(`Photo upload failed: ${error.message}`);
        }
      });
  }

  /**
   * Text input without immediate saving
   */
  onTextInput(itemId: string, text: string) {
    const item = this.galleryItems.find(item => item.id === itemId);
    if (item) {
      item.text = text;
      this.pendingChanges.add(itemId);
    }
  }

  /**
   * Save text input when leaving the text field
   */
  onTextBlur(itemId: string) {
    if (this.pendingChanges.has(itemId)) {
      this.logDebug('Text field left, saving changes:', { itemId });
      this.pendingChanges.delete(itemId);
      this.emitChanges(); // save here
    }
  }

  removeImage(itemId: string) {
    const item = this.galleryItems.find(item => item.id === itemId);
    if (item) {
      item.image = null;
      this.logDebug('Image removed:', { itemId });
      this.emitChanges();
    }
  }

  trackByFn(index: number, item: GalleryItem): string {
    return item.id;
  }

  // Updated: Now uses HTTP backend (async operation)
  private emitChanges() {
    if (!this.calendarDate) {
      this.logDebug('No calendar date set, skipping save');
      return;
    }

    const sanitizedData = this.sanitizeDebugData({
      totalItems: this.galleryItems.length,
      items: this.galleryItems
    });
    this.logDebug('Emitting changes:', sanitizedData);
    
    // Update service with HTTP backend (async)
    this.isSaving = true;
    this.errorMessage = null;
    
    this.calendarDataService.updateGalleryData(this.calendarDate, this.galleryItems)
      .subscribe({
        next: (success) => {
          this.isSaving = false;
          if (success) {
            this.lastSaveTime = new Date();
            this.logDebug('Data saved to server successfully');
            
            // Refresh local data to get real IDs from server
            this.refreshFromService();
          }
        },
        error: (error) => {
          this.isSaving = false;
          this.showError(`Save error: ${error.message}`);
        }
      });
    
    // Also emit for parent component compatibility
    this.itemsChanged.emit([...this.galleryItems]);
  }

  // Refresh data from service (gets real IDs from server)
  private refreshFromService() {
    if (this.calendarDate) {
      const freshData = this.calendarDataService.getGalleryData(this.calendarDate);
      if (freshData.length > 0) {
        this.galleryItems = [...freshData];
        this.logDebug('Refreshed from service with real IDs:', { 
          count: freshData.length,
          ids: freshData.map(item => item.id)
        });
      }
    }
  }

  // Show error message
  private showError(message: string) {
    this.errorMessage = message;
    this.logDebug('Error shown to user:', { message });
    setTimeout(() => {
      this.errorMessage = null;
    }, 5000);
  }

 
// Get full image URL for display
getImageUrl(imageUrl: string): string {
  if (!imageUrl) return '';

  // Base64 images
  if (imageUrl.startsWith('data:')) {
    return imageUrl;
  }

  // Already full URLs
  if (imageUrl.startsWith('http')) {
    return imageUrl;
  }
  // Relative URLs - convert to full URL
  if (imageUrl.startsWith('/')) {
    return `http://localhost:3000${imageUrl}`;
  }
  // Fallback
  return `http://localhost:3000/${imageUrl}`;
}

  // Debug utility methods
  private isDebugMode(): boolean {
    return typeof window !== 'undefined' && 
           (window.location.hostname === 'localhost' || 
            window.location.hostname.includes('127.0.0.1') ||
            window.location.port === '4200');
  }

  private logDebug(message: string, data?: any) {
    if (this.debugMode) {
      if (data !== undefined) {
        console.log(`[Gallery] ${message}`, data);
      } else {
        console.log(`[Gallery] ${message}`);
      }
    }
  }

  private sanitizeDebugData(data: any): any {
    if (typeof data === 'string') {
      return data.length > 100 ? data.substring(0, 100) + '... [truncated]' : data;
    }
    
    if (Array.isArray(data)) {
      return data.map(item => this.sanitizeDebugData(item));
    }
    
    if (typeof data === 'object' && data !== null) {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(data)) {
        if (key === 'image' && typeof value === 'string' && value.startsWith('data:')) {
          sanitized[key] = `[Image: ${value.split(',')[0]}, ${value.length} chars]`;
        } else if (key === 'items' && Array.isArray(value)) {
          sanitized[key] = value.map(item => this.sanitizeDebugData(item));
        } else {
          sanitized[key] = this.sanitizeDebugData(value);
        }
      }
      return sanitized;
    }
    
    return data;
  }
}