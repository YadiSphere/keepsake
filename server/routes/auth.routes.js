import { Router } from 'express';
import { createUser } from '../services/user.service.js';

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

export default route;