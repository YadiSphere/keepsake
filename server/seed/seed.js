import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import UserModel  from '../models/user.models.js';
import EntryModel from '../models/entry.models.js';
import PhotoModel from '../models/photo.models.js';

const SALT_WORK_FACTOR = 10;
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
  { user: null,
    travelDate: new Date('2025-05-23'), 
    textContent: 'Today just hanging around in Stanley Park!' 
},

];

const photos = [
  { entry: null,
    imageUrl: 'https://example.com/stanley-park.jpg', 
    caption: 'Stanley Park' },

];

async function seed() {
    //connect with database
 try{ await mongoose.connect(process.env.MONGO_URI);  
  console.log('Connected to MongoDB');


  // insert user if not available
    for (const u of users) {
      // Password hashing
      const salt  = await bcrypt.genSalt(SALT_WORK_FACTOR);
      const hash  = await bcrypt.hash(u.password, salt);

      await UserModel.updateOne(
        { username: u.username},     // search for existing username
        { 
          $setOnInsert: {
          username: u.username, 
          email: u.email, 
          $set:{             
          password: hash
           }
         }
        },
          {upsert: true }             // insert if not exists
      );

    }
    

 
 const createdUsers = await UserModel.find({
      username: { $in: users.map(u => u.username) }
    });
  

  //set ID for entries
   const lou = createdUsers.find(u => u.username === 'lou');
    entries[0].user = lou._id;

   // insert entries if not available
    for (const e of entries) {
      await EntryModel.updateOne(
        { user: e.user, textContent: e.textContent },    
        { $setOnInsert: { 
          user: e.user, 
          travelDate: e.travelDate, 
          textContent: e.textContent }
         },
        { upsert: true }
      );
    }

    const createdEntries = await EntryModel.find({
      textContent: { $in: entries.map(e => e.textContent) }
    });

    //set ID for Photo
    photos[0].entry = createdEntries.find(en => 
      en.textContent === entries[0].textContent)._id;

    // insert photo
    for (const p of photos) {
      await PhotoModel.updateOne(
        { entry: p.entry, caption: p.caption }, 
        { $setOnInsert: p },
        { upsert: true }
      );
    }

 
console.log(' Database seeded');
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  } finally {

    // close DB connection
    await mongoose.disconnect();
    console.log('Disconncted');
  }
}


// Call up seed function
seed();
