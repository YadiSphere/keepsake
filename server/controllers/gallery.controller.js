import EntryModel from '../models/entry.models.js';
import PhotoModel from '../models/photo.models.js';

export class GalleryController {
  
  // GET /api/gallery/dates - Get all dates that have entries FOR CURRENT USER
  static async getAllDatesWithData(req, res) {
    try {
      // Only get dates for current user
      const dates = await EntryModel.distinct('travelDate', { user: req.user.userId });
      
      // Format dates to YYYY-MM-DD strings and sort them
      const formattedDates = dates
        .filter(date => date) // Remove null dates
        .map(date => new Date(date).toISOString().split('T')[0])
        .sort();

      res.json({
        success: true,
        data: formattedDates,
        message: 'Dates retrieved successfully'
      });
    } catch (error) {
      console.error('Error getting dates:', error);
      res.status(500).json({
        success: false,
        message: 'Error retrieving dates',
        error: error.message
      });
    }
  }

  // GET /api/gallery/date/:date - Get all items for a specific date FOR CURRENT USER
  static async getGalleryByDate(req, res) {
    try {
      const { date } = req.params;
      const targetDate = new Date(date);

      //  Only find entries for current user
      const entries = await EntryModel.find({
        user: req.user.userId,  // ← HINZUGEFÜGT
        travelDate: {
          $gte: new Date(targetDate.setHours(0, 0, 0, 0)),
          $lt: new Date(targetDate.setHours(23, 59, 59, 999))
        }
      }).sort({ createdAt: 1 });

      // Build gallery items step by step
      const galleryItems = [];
      
      for (const entry of entries) {
        // Get all photos for this entry
        const photos = await PhotoModel.find({ entry: entry._id }).sort({ createdAt: 1 });
        
        // Build gallery item object
        const galleryItem = {
          id: entry._id.toString(),
          text: entry.textContent || '',
          date: entry.travelDate.toISOString().split('T')[0],
          image: null, // Always start with null
          photos: []
        };
        
        // Set image if photos exist
        if (photos && photos.length > 0 && photos[0].ImageUrl) {
          galleryItem.image = photos[0].ImageUrl;
        }
        
        // Build photos array
        if (photos && photos.length > 0) {
          galleryItem.photos = photos.map(photo => ({
            id: photo._id.toString(),
            imageUrl: photo.ImageUrl || '',
            caption: photo.caption || ''
          }));
        }
        
        galleryItems.push(galleryItem);
      }

      res.json({
        success: true,
        data: {
          date,
          items: galleryItems,
          count: galleryItems.length
        }
      });
    } catch (error) {
      console.error('Error getting gallery by date:', error);
      res.status(500).json({
        success: false,
        message: 'Error retrieving gallery data',
        error: error.message
      });
    }
  }

  /**
   * POST /api/gallery/date/:date - Create new entry for a date
   * Uses authenticated user from JWT token
   */
  static async createEntry(req, res) {
    try {
      const { date } = req.params;
      const { text, image } = req.body;
      
      // Get user ID from JWT token (added by authMiddleware)
      const userId = req.user.userId;

      // Create new entry with authenticated user
      const newEntry = new EntryModel({
        user: userId,
        travelDate: new Date(date),
        textContent: text || ''
      });

      await newEntry.save();

      // Build gallery item response
      const galleryItem = {
        id: newEntry._id.toString(),
        text: newEntry.textContent,
        date: newEntry.travelDate.toISOString().split('T')[0],
        image: null,
        photos: []
      };

      // If image is provided, create a photo record
      if (image && image.trim() !== '') {
        const photo = new PhotoModel({
          entry: newEntry._id,
          ImageUrl: image,
          caption: ''
        });
        await photo.save();
        
        // Update gallery item with photo
        galleryItem.image = photo.ImageUrl;
        galleryItem.photos = [{
          id: photo._id.toString(),
          imageUrl: photo.ImageUrl,
          caption: photo.caption
        }];
      }

      res.status(201).json({
        success: true,
        data: galleryItem,
        message: 'Entry created successfully'
      });
    } catch (error) {
      console.error('Error creating entry:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating entry',
        error: error.message
      });
    }
  }

  // PUT /api/gallery/entry/:id - Update existing entry (only if user owns it)
  static async updateEntry(req, res) {
    try {
      const { id } = req.params;
      const { text, date } = req.body;

      // Check if entry belongs to current user
      const existingEntry = await EntryModel.findOne({ 
        _id: id, 
        user: req.user.userId 
      });

      if (!existingEntry) {
        return res.status(404).json({
          success: false,
          message: 'Entry not found or you do not have permission to update it'
        });
      }

      // Prepare update data
      const updateData = {};
      if (text !== undefined) updateData.textContent = text;
      if (date !== undefined) updateData.travelDate = new Date(date);

      // Update entry in database
      const updatedEntry = await EntryModel.findByIdAndUpdate(
        id,
        updateData,
        { new: true }
      );

      // Get photos for response
      const photos = await PhotoModel.find({ entry: updatedEntry._id });

      // Build gallery item response
      const galleryItem = {
        id: updatedEntry._id.toString(),
        text: updatedEntry.textContent,
        date: updatedEntry.travelDate.toISOString().split('T')[0],
        image: null,
        photos: []
      };
      
      // Set image if photos exist
      if (photos && photos.length > 0 && photos[0].ImageUrl) {
        galleryItem.image = photos[0].ImageUrl;
      }
      
      // Build photos array
      if (photos && photos.length > 0) {
        galleryItem.photos = photos.map(photo => ({
          id: photo._id.toString(),
          imageUrl: photo.ImageUrl || ''
        }));
      }

      res.json({
        success: true,
        data: galleryItem,
        message: 'Entry updated successfully'
      });
    } catch (error) {
      console.error('Error updating entry:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating entry',
        error: error.message
      });
    }
  }

  // DELETE /api/gallery/entry/:id - Delete entry (only if user owns it)
  static async deleteEntry(req, res) {
    try {
      const { id } = req.params;

      //  Check if entry belongs to current user
      const existingEntry = await EntryModel.findOne({ 
        _id: id, 
        user: req.user.userId 
      });

      if (!existingEntry) {
        return res.status(404).json({
          success: false,
          message: 'Entry not found or you do not have permission to delete it'
        });
      }

      // First delete all photos for this entry
      await PhotoModel.deleteMany({ entry: id });

      // Then delete the entry itself
      const deletedEntry = await EntryModel.findByIdAndDelete(id);

      res.json({
        success: true,
        message: 'Entry and associated photos deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting entry:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting entry',
        error: error.message
      });
    }
  }

  // POST /api/gallery/entry/:entryId/photo - Add photo to existing entry (only if user owns it)
  static async addPhoto(req, res) {
    try {
      const { entryId } = req.params;
      const file = req.file;

      if (!file) {
        return res.status(400).json({
          success: false,
          message: 'No image file provided'
        });
      }

      // Check if entry exists and belongs to current user
      const entry = await EntryModel.findOne({ 
        _id: entryId, 
        user: req.user.userId 
      });

      if (!entry) {
        return res.status(404).json({
          success: false,
          message: 'Entry not found or you do not have permission to add photos'
        });
      }

      // Create image URL (served by express.static)
      const imageUrl = `/uploads/${file.filename}`;

      // Save photo to database
      const newPhoto = new PhotoModel({
        entry: entryId,
        ImageUrl: imageUrl
      });

      await newPhoto.save();

      res.status(201).json({
        success: true,
        data: {
          id: newPhoto._id.toString(),
          imageUrl: newPhoto.ImageUrl,
          caption: newPhoto.caption
        },
        message: 'Photo added successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error adding photo',
        error: error.message
      });
    }
  }
}