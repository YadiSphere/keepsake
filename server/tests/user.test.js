import mongoose from 'mongoose';
import dotenv from 'dotenv';
import UserModel from '../models/user.models.js'; 
import EntryModel from '../models/entry.models.js';
import PhotoModel from '../models/photo.models.js';

dotenv.config();                  // ensures that process.env.MONGO_URI is set

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);  //  here ENV-Variable 
}); 

//Jest deletes all existing users before each test and the user can always be created again.
beforeEach(async () => {
  await UserModel.deleteMany();
  await EntryModel.deleteMany();
  await PhotoModel.deleteMany();  
  })
;

afterAll(async () => {
  await mongoose.disconnect();
});


describe('UserModel', () => {
  it('creates a user and hashes the password', async () => {
    //  Example data
    const userData = {
      username: 'testuser',
      email:    'test@example.com',
      password: 'Secret123'
    };

    // Create call with the real values
    const user = await UserModel.create(userData);

    // Assertions
    expect(user).toBeDefined();
    expect(user.username).toBe(userData.username);
    expect(user.email).toBe(userData.email);

    //Password must be hashed, not the same as cleartext
    expect(user.password).not.toBe(userData.password);
    expect(user.password.length).toBeGreaterThan(0);
  });
});
