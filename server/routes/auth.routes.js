import { Router } from 'express';
import { createUser, loginUser } from '../services/user.service.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import EntryModel from '../models/entry.models.js';
import PhotoModel from '../models/photo.models.js';
import UserModel from '../models/user.models.js';

const router = Router();

/**
 * POST /auth/registration
 * - creates new User via createUser()
 * - delivers basic-user-information
 */
router.post('/registration', async (req, res, next) => {
   try {
    const { user } = await createUser(req.body);
    return res.status(201).json({ message: 'User successfully registered', user });

  } catch (err) { 
    next(err); 
  }
});

/**
 * POST /auth/login
 * - Data in Body: { email, password }
 * - calls loginUser(), error handling, JSON-Answer { user, token }
 */
router.post('/login', async (req, res) => {
  try {
    const { user, token } = await loginUser(req.body);
    return res.status(200).json({ user, token });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
});

/**
 * DELETE /auth/account
 * - Deletes user account and all associated data
 */
router.delete('/account', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Delete all user's photos first
    const userEntries = await EntryModel.find({ user: userId });
    for (const entry of userEntries) {
      await PhotoModel.deleteMany({ entry: entry._id });
    }
    
    // Delete all user's entries
    await EntryModel.deleteMany({ user: userId });
    
    // Delete user account
    await UserModel.findByIdAndDelete(userId);
    
    res.json({ 
      success: true, 
      message: 'Account and all data deleted successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting account',
      error: error.message 
    });
  }
});

export default router;