import dotenv from 'dotenv';
dotenv.config(); // loads .env 

import express from 'express';
import mongoose from 'mongoose';
import Entry from './models/entry.models.js';
// Import tools needed to work with file paths
import cors from 'cors'; //frontend communication
import path from 'path';
import { fileURLToPath } from 'url';

//Routes
import userRoutes from './routes/user.routes.js';
import authRoutes from './routes/auth.routes.js';
import galleryRoutes from './routes/gallery.routes.js';

// ES Module __dirname equivalent (Making own __dirname because ES modules don't have it automatically)

/*Get the current file location as a URL
* import.meta.url (like: file:///C:/project/server/server.js )
* Now __filename is a normal path (like: C:/project/server/server.js)
*/
const __filename = fileURLToPath(import.meta.url);

/*Get just the folder part (remove the filename)
* Now __dirname is just the folder: "C:/project/server"
*/
const __dirname = path.dirname(__filename);

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error(' missing MONGO_URI  in .env');
  process.exit(1);
}

  //  DB- Connection (with Top-Level Await in ESM)
try {
  await mongoose.connect(uri);
  console.log('Connected with MongoDB ');
} catch (err) {
  console.error('MongoDB- Error:', err);
}


const app = express();

//Middleware
app.use(cors()); // allows frontend access
app.use(express.json({ limit: '10mb' })); //for Base64 images
app.use(express.urlencoded({ extended: true }));

// Debug routes - only in development
if (process.env.NODE_ENV === 'development') {
  app.get('/api/debug/db/:date', async (req, res) => {
    try {
      const { date } = req.params;
      
      
      const entries = await Entry.find({ travelDate: date }); 
      console.log(`DEBUG DB for ${date}:`, entries.length, 'entries found');
      
      res.json({
        success: true,
        date: date,
        count: entries.length,
        entries: entries.map(entry => ({
          id: entry._id || entry.id,
          date: entry.travelDate, 
          text: entry.textContent?.substring(0, 50) + '...' || 'No text', 
          user: entry.user,
          createdAt: entry.createdAt || 'unknown'
        }))
      });
    } catch (error) {
      console.error('DEBUG DB Error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // show all data
  app.get('/api/debug/all', async (req, res) => {
    try {
      const allEntries = await Entry.find({}).populate('user', 'username email');
      const grouped = {};
      
      allEntries.forEach(entry => {
        const date = entry.travelDate; // ✅ Korrigiert
        if (!grouped[date]) grouped[date] = [];
        grouped[date].push(entry);
      });
      
      console.log('DEBUG ALL ENTRIES:', Object.keys(grouped).length, 'dates');
      
      res.json({
        success: true,
        totalEntries: allEntries.length,
        dateCount: Object.keys(grouped).length,
        byDate: Object.keys(grouped).map(date => ({
          date: date,
          count: grouped[date].length,
          entries: grouped[date].map(entry => ({
            id: entry._id || entry.id,
            text: entry.textContent?.substring(0, 30) + '...' || 'No text', // ✅ Korrigiert
            user: entry.user?.username || 'Unknown user',
            createdAt: entry.createdAt
          }))
        }))
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
}

/*Static files for uploaded images
* this always finds the uploads folder next to server.js file
*/
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); 


// Routes
app.use('/api/users',  userRoutes); 
app.use('/api/auth', authRoutes);
app.use('/api/gallery', galleryRoutes);


// Error middleware - simple Catch-All
app.use((err, _req, res, _next) => {
console.error('GLOBALER ERROR-HANDLER:',err);


  res.status(err.status || 500).json({
     message: err.message });
});



const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server läuft auf Port ${PORT}`));