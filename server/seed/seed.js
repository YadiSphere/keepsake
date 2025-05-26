import mongoose from 'mongoose';
import dotenv from 'dotenv';
import UserModel  from '../models/user.models.js';
import EntryModel from '../models/entry.models.js';
import PhotoModel from '../models/photo.models.js';

dotenv.config();

// example Data
const users = [
  { username: 'ziggy', 
    email: 'ziggy@test.de', 
    password: 'miau123!' },

  { username: 'lou',   
    email: 'lou@test.de', 
   password: 'fauch123!' }
];

const entries = [
  { user: createdUsers[0]._id,
    travelDate: new Date(), 
    textContent: 'Today just hanging around in Stanley Park!' 
},

];

const photos = [
  { entry: createdEntries[1]._id,
    imageUrl: 'https://…', 
    caption: 'Stanley Park' },

];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);  
  console.log('Connected to MongoDB');

  await UserModel.deleteMany();
  await EntryModel.deleteMany();
  await PhotoModel.deleteMany();

 

  // create new Data
  const createdUsers = await UserModel.insertMany(users);

 
  const lou = createdUsers.find(u => u.username === 'lou');
  entries[0].user = lou._id;

  // create new entries
  const createdEntries = await EntryModel.insertMany(entries);

  photos[0].entry = createdEntries[0]._id;
  photos[0].imageUrl = 'https://example.com/stanley-park.jpg';

  await PhotoModel.insertMany(photos);

  console.log('Database seeded');
  await mongoose.disconnect();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});