import dotenv from 'dotenv';
dotenv.config(); // loads .env 

import express from 'express';
import mongoose from 'mongoose';
import userRoutes from './routes/user.routes.js';
import authRoutes from './routes/auth.routes.js';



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
app.use('/auth', authRoutes)


// Error middleware - simple Catch-All
app.use((err, req, res, next) => {
console.error('GLOBALER ERROR-HANDLER:',err);


  res.status(err.status || 500).json({
     message: err.message });
});



const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server läuft auf Port ${PORT}`));
