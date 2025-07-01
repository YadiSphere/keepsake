/**
 * Frontend Gallery Item - matches backend GalleryController response
 */
export interface GalleryItem {
  id: string;              // Backend sends entry._id.toString() (STRING!)
  text: string;            // entry.textContent
  date: string;            // entry.travelDate as YYYY-MM-DD
  image: string | null;    // photos[0].ImageUrl or null
  photos: GalleryPhoto[];  // Array of photos for this entry
}

/**
 * Photo object within GalleryItem
 */
export interface GalleryPhoto {
  id: string;              // photo._id.toString()
  imageUrl: string;        // photo.ImageUrl (e.g., "/uploads/filename.jpg")
  caption: string;         // photo.caption
}

/**
 * API Response format - your controller's standard response
 */
export interface ApiResponse<T> {
  success: boolean;        
  data?: T;               
  message: string;        
  error?: string;         
}

/**
 * Gallery by Date Response - GET /api/gallery/date/:date
 */
export interface GalleryByDateResponse {
  [x: string]: any;
  date: string;           
  items: GalleryItem[];   
  count: number;          
}

/**
 * Create Entry Request - POST /api/gallery/date/:date
 */
export interface CreateEntryRequest {
  text?: string;          
  image?: string;         
}

/**
 * Update Entry Request - PUT /api/gallery/entry/:id
 */
export interface UpdateEntryRequest {
  text?: string;          
  date?: string;          
}

/**
 * Add Photo Response - from your backend addPhoto endpoint
 */
export interface AddPhotoResponse {
  id: string;             // photo._id.toString()
  imageUrl: string;       // photo.ImageUrl
  caption: string;        // photo.caption
}
