import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface GalleryItem {
  id: number;
  image?: string;
  text: string;
  date?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CalendarDataService {
  private galleryDataMap = new Map<string, GalleryItem[]>();
  private dataSubject = new BehaviorSubject<Map<string, GalleryItem[]>>(new Map());
  
  public data$ = this.dataSubject.asObservable();

  constructor() {
    this.loadFromLocalStorage();
  }

  updateGalleryData(date: string, items: GalleryItem[]) {
    this.galleryDataMap.set(date, items);
    this.dataSubject.next(new Map(this.galleryDataMap));
    this.saveToLocalStorage();
  }

  getGalleryData(date: string): GalleryItem[] {
    return this.galleryDataMap.get(date) || [];
  }

  hasDataForDate(date: string): boolean {
    const items = this.galleryDataMap.get(date);
    return items !== undefined && items.length > 0 && 
           items.some(item => item.text.trim() !== '' || item.image !== '');
  }

  getAllDatesWithData(): string[] {
    return Array.from(this.galleryDataMap.keys()).filter(date => this.hasDataForDate(date));
  }

  // Migration: Import old gallery data
  importLegacyData(legacyData: { [key: string]: GalleryItem[] }) {
    Object.entries(legacyData).forEach(([date, items]) => {
      this.galleryDataMap.set(date, items);
    });
    this.dataSubject.next(new Map(this.galleryDataMap));
    this.saveToLocalStorage();
  }

  private saveToLocalStorage() {
    try {
      const dataObject = Object.fromEntries(this.galleryDataMap);
      localStorage.setItem('calendarGalleryData', JSON.stringify(dataObject));
    } catch (e) {
      console.warn('Could not save to localStorage:', e);
    }
  }

  private loadFromLocalStorage() {
    try {
      // Neue Daten laden
      const stored = localStorage.getItem('calendarGalleryData');
      if (stored) {
        const dataObject = JSON.parse(stored);
        this.galleryDataMap = new Map(Object.entries(dataObject));
        this.dataSubject.next(new Map(this.galleryDataMap));
        return;
      }

      // Migration: Alte Daten importieren
      const oldData = localStorage.getItem('calendarGallery');
      if (oldData) {
        const parsedOldData = JSON.parse(oldData);
        this.importLegacyData(parsedOldData);
        // Alte Daten löschen nach Migration
        localStorage.removeItem('calendarGallery');
      }
    } catch (e) {
      console.warn('Could not load from localStorage:', e);
    }
  }
}