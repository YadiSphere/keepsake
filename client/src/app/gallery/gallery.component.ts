import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface GalleryItem {
  id: number;
  image?: string;
  text: string;
  date?: string;
}

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gallery.component.html',
  styleUrls: ['./gallery.component.scss']
})
export class GalleryComponent {
  @Input() calendarDate?: string; // Date from calendar
  @Input() existingItems: GalleryItem[] = [];
  @Output() itemsChanged = new EventEmitter<GalleryItem[]>();

  galleryItems: GalleryItem[] = [];

  ngOnInit() {
    // Load existing items or initialize example items
    if (this.existingItems.length > 0) {
      this.galleryItems = [...this.existingItems];
    } else {
      this.initializeExampleItems();
    }
  }

  private initializeExampleItems() {
    this.galleryItems = [
      {
        id: 1,
        image: '',
        text: 'Here you can enter your text for this calendar day. Describe events, notes or important information.',
        date: this.calendarDate
      }
    ];
  }

  addGalleryItem() {
    const newId = this.galleryItems.length > 0 
      ? Math.max(...this.galleryItems.map(item => item.id)) + 1 
      : 1;
    
    this.galleryItems.push({
      id: newId,
      image: '',
      text: '',
      date: this.calendarDate
    });
    
    this.emitChanges();
  }

  deleteItem(id: number) {
    if (confirm('Do you really want to delete this entry?')) {
      this.galleryItems = this.galleryItems.filter(item => item.id !== id);
      this.emitChanges();
    }
  }

  onImageUpload(event: Event, itemId: number) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const item = this.galleryItems.find(item => item.id === itemId);
        if (item && e.target?.result) {
          item.image = e.target.result as string;
          this.emitChanges();
        }
      };
      
      reader.readAsDataURL(file);
    }
  }

  onTextChange(itemId: number, text: string) {
    const item = this.galleryItems.find(item => item.id === itemId);
    if (item) {
      item.text = text;
      this.emitChanges();
    }
  }

  trackByFn(index: number, item: GalleryItem): number {
    return item.id;
  }

  private emitChanges() {
    this.itemsChanged.emit([...this.galleryItems]);
  }
}