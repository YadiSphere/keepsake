import './config/database.js';    /* connection to MongoDB */
import express from 'express';

const app = express();
app.use(express.json());          // Body-Parsing aktivieren

// Hier kommen später die Routen hin
// z.B. import userRouter from './routes/user.routes.js';
//      app.use('/users', userRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server läuft auf Port ${PORT}`));