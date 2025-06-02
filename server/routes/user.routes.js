import { Router } from 'express';
import UserModel from '../models/user.models.js';

const router = Router();

/*
 * GET/users
 * - for user lists in the admin area
 * - !!!! maybe change it to Homepage later!!!!!!!!!!
 */

// GET /users
router.get('/', async (req, res, next) => {
  try {
    const all = await UserModel.find().select('-password'); // don't send the hash password!
    res.json(all);
  } catch (e) {
    next(e);
  }
});



export default router;

