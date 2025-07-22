import dotenv from 'dotenv';
dotenv.config(); // loads .env 

// Remove debug routes for production security 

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