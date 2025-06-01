import { Router } from 'express';
import UserModel from '../models/user.models.js';

const route = Router();


// GET /users
route.get('/', async (req, res, next) => {
  try {
    const users = await UserModel.find(); //Gets all user documents from the database
    res.json(users);
  } catch (err) { next(err); }
});

// POST /users
route.post('/', async (req, res, next) => {
    console.log('POST /users body:', req.body);

  try {
    const user = await UserModel.create(req.body); //create new User in DB
    await user.save(); // throws automatically vatidate error
    res.status(201).json(user); // status(201)->success, new object created 
                                // json(user) -> returns the user object just created as JSON
  } catch (err) { next(err); } //Error-Handling- directs to middleware
});

export default route;

