
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./db');
const dataRoutes = require('./routes/dataRoutes');

const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api', dataRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server is running on port: ${PORT}`));
