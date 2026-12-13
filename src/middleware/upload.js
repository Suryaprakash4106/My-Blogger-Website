const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const directory = path.join(__dirname, '..', '..', 'public', 'uploads');
fs.mkdirSync(directory, { recursive: true });
const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const extensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const storage = multer.diskStorage({
  destination: (_req, _file, done) => done(null, directory),
  filename: (_req, file, done) => done(null, `${crypto.randomUUID()}${extensions[file.mimetype] || '.img'}`)
});
module.exports = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, done) => allowed.has(file.mimetype) ? done(null, true) : done(new Error('Upload a JPG, PNG, WebP, or GIF image.'))
});
