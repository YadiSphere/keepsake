import express from 'express';
import { GalleryController } from '../controllers/gallery.controller.js';
import { upload } from '../middleware/upload.middleware.js';
import { authMiddleware } from '../middleware/auth.middleware.js'; 
const router = express.Router();

/*GALLERY ROUTES */ 

// GET /api/gallery/dates - returns all dates that have gallery entries (protected)
router.get('/dates', authMiddleware, GalleryController.getAllDatesWithData);

// GET /api/gallery/date/:date - returns gallery items for specific date (protected) 
router.get('/date/:date', authMiddleware, GalleryController.getGalleryByDate);

// POST /api/gallery/date/:date - creates new gallery entry for date (protected)
router.post('/date/:date', authMiddleware, GalleryController.createEntry);

// PUT /api/gallery/entry/:id - updates existing gallery entry (protected)
router.put('/entry/:id', authMiddleware, GalleryController.updateEntry);

// DELETE /api/gallery/entry/:id - deletes gallery entry and its photos (protected)
router.delete('/entry/:id', authMiddleware, GalleryController.deleteEntry);

/*PHOTO ROUTES*/

// POST /api/gallery/entry/:entryId/photo - uploads photo to gallery entry (protected)
router.post('/entry/:entryId/photo', authMiddleware, upload.single('image'), GalleryController.addPhoto);


export default router;