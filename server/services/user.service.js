import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import UserModel from '../models/user.models.js';

const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET;

/**
 * Creates new user:
 * - Validates username, email, password
 * - checks dublikate (username or email)
 * - Hashs password
 * - saves the user in MongoDB
 * - creates JWT-Token
 *
 * @param {{ username: string, email: string, password: string }} data
 * @returns {Promise<{ user: { _id, username, email }, token: string }>}
 * @throws {Error} for vaidation or Database Error
 */
export async function createUser(data) {
  const { username, email, password } = data;

  //  Validation
   if (!username || !email || !password) {
    const err = new Error('username, email und password sind erforderlich.');
    err.status = 400;
    throw err;
  }
  if (username.length < 3 || username.length > 20) {
    const err = new Error('Username muss 3–20 Zeichen lang sein.');
    err.status = 400;
    throw err;
  }
  const emailRegex = /^\S+@\S+\.\S+$/;
  if (!emailRegex.test(email)) {
    const err = new Error('Ungültige E-Mail-Adresse.');
    err.status = 400;
    throw err;
  }

  //  checks dublikate (username or email)
  const existing = await UserModel.findOne({
    $or: [{ username: username }, { email: email }]
  });
  if (existing) {
    const err = new Error('Username oder E-Mail bereits vergeben.');
    err.status = 409;
    throw err;
  }

  // hashing password
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const hash = await bcrypt.hash(password, salt);

  // saves user
  const newUser = await UserModel.create({
    username,
    email,
    password: hash
  });

  // creates JWT-Token
  const token = jwt.sign(
    { userId: newUser._id, username: newUser.username },
    JWT_SECRET,
    { expiresIn: '2h' }
  );

  return {
    user: {
      _id: newUser._id,
      username: newUser.username,
      email: newUser.email
    },
    token
  };
}
