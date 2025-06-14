import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CalendarDataService } from '../services/calendar-data.service';
import { ApiService } from '../services/api.service';
import { GalleryItem, GalleryPhoto } from '../models/gallery.models';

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
  
  // Status tracking for HTTP operations
  isSaving = false;
  lastSaveTime: Date | null = null;
  errorMessage: string | null = null;
  isUploading = false;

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

  deleteItem(id: string) {
    if (confirm('Do you really want to delete this entry?')) {
      const itemsBefore = this.galleryItems.length;
      this.galleryItems = this.galleryItems.filter(item => item.id !== id);
      this.logDebug('Deleted item:', { 
        deletedId: id, 
        itemsBefore, 
        itemsAfter: this.galleryItems.length 
      });
      this.emitChanges();
    }
  }

  onImageUpload(event: Event, itemId: string) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Validate file size
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        alert('The file is too large. Please select an image smaller than 5MB.');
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
      
      // Convert to base64 for immediate storage
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const item = this.galleryItems.find(item => item.id === itemId);
        if (item && e.target?.result) {
          item.image = e.target.result as string;
          this.logDebug('Image uploaded successfully (base64):', { 
            itemId, 
            imageLength: item.image.length 
          });
          this.emitChanges();
        }
      };
      
      reader.onerror = () => {
        console.error('Error reading file:', file.name);
        alert('Error reading the file. Please try again.');
      };
      
      reader.readAsDataURL(file);
    }
  }

  onTextChange(itemId: string, text: string) {
    const item = this.galleryItems.find(item => item.id === itemId);
    if (item) {
      item.text = text;
      this.logDebug('Text changed:', { 
        itemId, 
        textLength: text.length,
        textPreview: text.substring(0, 50) + (text.length > 50 ? '...' : '')
      });
      this.emitChanges();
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

  // Manual save method
  saveData() {
    this.emitChanges();
  }

  // Migration helper
  migrateLocalStorageData() {
    this.logDebug('Starting localStorage migration...');
    this.calendarDataService.migrateFromLocalStorage()
      .subscribe({
        next: (success) => {
          if (success) {
            this.logDebug('Migration completed successfully');
            alert('Migration completed! Your localStorage data has been moved to the server.');
            this.refreshFromService();
          } else {
            this.logDebug('No localStorage data found to migrate');
            alert('No localStorage data found to migrate.');
          }
        },
        error: (error) => {
          this.logDebug('Migration failed:', { error: error.message });
          alert(`Migration failed: ${error.message}`);
        }
      });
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
    if (imageUrl.startsWith('data:')) {
      return imageUrl; // Base64 image
    }
    return this.apiService.getFullImageUrl(imageUrl);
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