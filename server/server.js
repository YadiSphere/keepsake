import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import userRoutes from './routes/user.routes.js';


dotenv.config(); // loads .env 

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
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// define routs here
app.use('/users',  userRoutes);


// Error middleware - simple Catch-All
app.use((err, req, res, next) => {
  console.error(err);

   // Mongoose throws ValidationError-> 400
  if (err.name === 'ValidationError') {
    // collect all field errors and send it back as a JSON alle Feld-Fehler und schicke sie im JSON zurück
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ 
      message: 'Validation failed', 
      errors: messages });
  }

  res.status(err.status || 500).json({
     message: err.message });
});



const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server läuft auf Port ${PORT}`));
