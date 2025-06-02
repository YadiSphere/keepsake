import { Router } from 'express';
import { createUser,loginUser } from '../services/user.service.js';

const route = Router();

/**
 * POST /auth/registration
 * - creataes new User via createUser()
 * - delivers token and basic-user-inormations
 */

// POST /registration
route.post('/registration', async (req, res, next) => {
   try {
    const { user, token } = await createUser(req.body);
    return res.status(201).json({ user, token });// status(201)->success, new object created  + status(201)->success, new object created 

  } catch (err) { next(err); } //Error-Handling- directs to middleware
});

/**
 * POST /auth/login
 *  - Data in Body: { email, password }
 *  - calls loginUser() , error handling, JSON‐Answear { user, token }
 */
router.post('/login', async (req, res) => {
  try {
    const { user, token } = await loginUser(req.body);
    return res.status(200).json({ user, token });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
});

export default route;