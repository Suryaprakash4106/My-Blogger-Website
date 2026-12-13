const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const connectDatabase = require('./config/database');
const User = require('./models/User');
const { authenticate, adminOnly } = require('./middleware/auth');
const upload = require('./middleware/upload');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('replace-with-')) throw new Error('Set a unique JWT_SECRET of at least 32 characters in .env before starting the app.');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});
const allowedOrigins = new Set(['5500', '5501', '5502', '5503'].flatMap(port => [
  `http://localhost:${port}`, `http://127.0.0.1:${port}`
]));
for (const origin of (process.env.CORS_ORIGIN || '').split(',').map(value => value.trim()).filter(Boolean)) allowedOrigins.add(origin);
app.use(cors({ origin: (origin, callback) => {
  if (!origin || allowedOrigins.has(origin) || allowedOrigins.has('*')) return callback(null, true);
  return callback(new Error('This browser origin is not allowed. Add it to CORS_ORIGIN in .env.'));
} }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/posts', require('./routes/posts.routes'));
app.use('/api', require('./routes/dashboard.routes'));
app.use('/api/admin', authenticate, adminOnly, require('./routes/admin.routes'));
app.post('/api/upload', authenticate, upload.single('cover'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose an image to upload.' });
  return res.status(201).json({ url: `/uploads/${req.file.filename}` });
});
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

app.use((error, _req, res, _next) => {
  if (error.code === 11000) return res.status(409).json({ error: 'That email or username is already in use.' });
  if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ error: 'Please check the submitted information.' });
  if (error.name === 'MulterError') return res.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller.' : 'The image could not be uploaded.' });
  if (error.status === 400 || error.status === 413) return res.status(error.status).json({ error: error.status === 413 ? 'The request is too large.' : 'Please check the submitted information.' });
  const status = error.message?.startsWith('Upload a') ? 400 : 500;
  if (status === 500) console.error(error);
  return res.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again.' : error.message });
});

app.ready = connectDatabase().then(async () => {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const existing = await User.findOne({ role: 'admin' });
    if (!existing) await User.create({ firstName: 'Site', lastName: 'Admin', email: process.env.ADMIN_EMAIL, username: process.env.ADMIN_USERNAME || 'admin', password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12), role: 'admin' });
  }
}).catch(error => {
  console.error('Database startup failed:', error.message);
  throw error;
});

module.exports = app;
