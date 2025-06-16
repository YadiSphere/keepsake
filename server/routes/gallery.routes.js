import express from 'express';
import { GalleryController } from '../controllers/gallery.controller.js';
import { upload } from '../middleware/upload.middleware.js';

const router = express.Router();


/*GALLERY ROUTES */ 


// GET /api/gallery/dates
// Returns all dates that have gallery entries
router.get('/dates', GalleryController.getAllDatesWithData);

// GET /api/gallery/date/:date  
// Returns all gallery items for a specific date
// Example: GET /api/gallery/date/2025-06-13
router.get('/date/:date', GalleryController.getGalleryByDate);

// POST /api/gallery/date/:date
// Creates a new gallery entry for a specific date
// Body: { text: "My text", image: "base64..." }
router.post('/date/:date', GalleryController.createEntry);

// PUT /api/gallery/entry/:id
// Updates an existing entry
// Body: { text: "Updated text", date: "2025-06-14" }
router.put('/entry/:id', GalleryController.updateEntry);

// DELETE /api/gallery/entry/:id
// Deletes an entry and all its photos
router.delete('/entry/:id', GalleryController.deleteEntry);


/*PHOTO ROUTES*/


// POST /api/gallery/entry/:entryId/photo
// Adds a photo to an existing entry (file upload)
// Uses multer middleware for file handling
router.post('/entry/:entryId/photo', upload.single('image'), GalleryController.addPhoto);

// Export the router
export default router;