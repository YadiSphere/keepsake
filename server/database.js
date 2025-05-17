import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();  // pulls MONGODB_URI from .env

mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('Mit MongoDB verbunden'))
.catch(err => console.error('MongoDB-Fehler:', err));

export default mongoose;