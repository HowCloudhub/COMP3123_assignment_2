require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const users = require('./routes/users');
const employees = require('./routes/employees');

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required. Copy .env.example to .env and set it.');
const app = express();
const logDirectory = path.join(__dirname, '.logs');
fs.mkdirSync(logDirectory, { recursive: true });
const logStream = fs.createWriteStream(path.join(logDirectory, 'access.log'), { flags: 'a' });

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000', methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(morgan('combined', { stream: logStream }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { dotfiles: 'deny', index: false, fallthrough: false }));

app.get('/', (_req, res) => res.json({ name: 'COMP3123 Assignment 2 API', health: '/health' }));
app.get('/health', (_req, res) => res.status(200).json({ status: 'OK', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.use('/api/v1/user', users);
app.use('/api/v1/emp', employees);
app.use((req, res) => res.status(404).json({ status: false, message: 'Route not found.' }));
app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  res.status(status).json({ status: false, message: status >= 500 ? 'An unexpected server error occurred.' : error.message });
});

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/comp3123_assignment2')
  .then(() => app.listen(port, () => console.log(`API listening on port ${port}`)))
  .catch((error) => { console.error('Database connection failed:', error.message); process.exit(1); });
