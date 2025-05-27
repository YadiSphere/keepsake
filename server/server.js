import dotenv from 'dotenv';
import mongoose from 'mongoose';
import express from 'express';
import userRoutes from './routes/user.routes.js';


dotenv.config(); // loads .env 

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error(' MONGO_URI fehlt in .env');
  process.exit(1);
}


  //  DB- Connection (with Top-Level Await in ESM)
try {
  await mongoose.connect(uri);
  console.log('Mit MongoDB verbunden');
} catch (err) {
  console.error('MongoDB-Fehler:', err);
}


const app = express();
app.use(express.json());

// define routs here
app.use('/users',  userRoutes);

app.get('/', (req, res) => res.send('Hello World!')); // Smoke-Endpoint(placeholder)- as long I don't have defined Endpoints, it helps to test whether Express actually answers requests


// Error middleware - simple Catch-All
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server läuft auf Port ${PORT}`));
