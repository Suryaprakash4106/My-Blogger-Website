require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'nexus_super_secret_key_2025';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/nexusblog';

// ── Middleware ──
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Uploads folder
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `cover_${Date.now()}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// ── MongoDB Connection ──
mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    seedAdmin(); // create default admin if not exists
  })
  .catch(err => console.error('❌ MongoDB error:', err));

// ── Schemas ──
const userSchema = new mongoose.Schema({
  firstName:  { type: String, required: true, trim: true },
  lastName:   { type: String, required: true, trim: true },
  email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
  username:   { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:   { type: String, required: true },
  role:       { type: String, enum: ['user', 'admin'], default: 'user' },
  createdAt:  { type: Date, default: Date.now }
});

const postSchema = new mongoose.Schema({
  title:      { type: String, required: true },
  excerpt:    { type: String, default: '' },
  content:    { type: String, required: true },
  author:     { type: String, required: true },
  authorId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  category:   { type: String, default: 'General' },
  tags:       [String],
  status:     { type: String, enum: ['draft', 'published'], default: 'draft' },
  coverImage: { type: String, default: '' },
  views:      { type: Number, default: 0 },
  likes:      [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt:  { type: Date, default: Date.now },
  updatedAt:  { type: Date, default: Date.now }
});

const commentSchema = new mongoose.Schema({
  postId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  name:      { type: String, required: true },
  email:     { type: String, default: '' },
  text:      { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const User    = mongoose.model('User', userSchema);
const Post    = mongoose.model('Post', postSchema);
const Comment = mongoose.model('Comment', commentSchema);

// ── Seed Admin ──
async function seedAdmin() {
  try {
    const exists = await User.findOne({ role: 'admin' });
    if (!exists) {
      const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@2025!', 10);
      await User.create({
        firstName: 'Admin',
        lastName:  'User',
        email:     process.env.ADMIN_EMAIL || 'admin@nexusblog.com',
        username:  'admin',
        password:  hash,
        role:      'admin'
      });
      console.log('✅ Default admin created — email: admin@nexusblog.com  password: Admin@2025!');
      console.log('   ⚠️  Change these via .env: ADMIN_EMAIL and ADMIN_PASSWORD');
    }
  } catch (e) {
    console.error('Seed error:', e.message);
  }
}

// ── Auth Middleware ──
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

// ══════════════════════════════════════════════
// AUTH ROUTES
// ══════════════════════════════════════════════

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, email, username, password } = req.body;
    if (!firstName || !lastName || !email || !username || !password)
      return res.status(400).json({ error: 'All fields required' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists) return res.status(409).json({ error: 'Email or username already taken' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ firstName, lastName, email, username, password: hash });

    const token = jwt.sign(
      { id: user._id, email: user.email, username: user.username, role: user.role, firstName: user.firstName },
      JWT_SECRET, { expiresIn: '7d' }
    );
    res.json({ token, user: { id: user._id, firstName: user.firstName, lastName: user.lastName, email: user.email, username: user.username, role: user.role } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user._id, email: user.email, username: user.username, role: user.role, firstName: user.firstName },
      JWT_SECRET, { expiresIn: '7d' }
    );
    res.json({ token, user: { id: user._id, firstName: user.firstName, lastName: user.lastName, email: user.email, username: user.username, role: user.role } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get current user
app.get('/api/auth/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// ══════════════════════════════════════════════
// POST ROUTES
// ══════════════════════════════════════════════

// Get all published posts (public)
app.get('/api/posts', async (req, res) => {
  try {
    const { category, search, page = 1, limit = 9, status } = req.query;
    const query = {};

    // Public always gets only published unless authenticated admin
    query.status = 'published';

    if (category && category !== 'All') query.category = category;
    if (search) query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { excerpt: { $regex: search, $options: 'i' } },
      { content: { $regex: search, $options: 'i' } }
    ];

    const total = await Post.countDocuments(query);
    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('-content');

    res.json({ posts, total, pages: Math.ceil(total / limit) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get single post
app.get('/api/posts/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.status !== 'published') return res.status(403).json({ error: 'Post not published' });

    // Increment views
    post.views += 1;
    await post.save();

    res.json(post);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Create post
app.post('/api/posts', auth, async (req, res) => {
  try {
    const { title, excerpt, content, category, tags, status, coverImage } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' });

    const user = await User.findById(req.user.id);
    const post = await Post.create({
      title, excerpt, content, category,
      tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      status: status || 'draft',
      coverImage: coverImage || '',
      author: `${user.firstName} ${user.lastName}`,
      authorId: user._id
    });
    res.json(post);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Update post
app.put('/api/posts/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Not found' });
    if (post.authorId.toString() !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Not authorized' });

    const { title, excerpt, content, category, tags, status, coverImage } = req.body;
    post.title = title || post.title;
    post.excerpt = excerpt ?? post.excerpt;
    post.content = content || post.content;
    post.category = category || post.category;
    post.tags = tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : post.tags;
    post.status = status || post.status;
    post.coverImage = coverImage ?? post.coverImage;
    post.updatedAt = new Date();
    await post.save();
    res.json(post);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Delete post
app.delete('/api/posts/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Not found' });
    if (post.authorId.toString() !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Not authorized' });
    await post.deleteOne();
    await Comment.deleteMany({ postId: req.params.id });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Like / Unlike
app.post('/api/posts/:id/like', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Not found' });
    const uid = new mongoose.Types.ObjectId(req.user.id);
    const idx = post.likes.findIndex(l => l.equals(uid));
    if (idx === -1) post.likes.push(uid);
    else post.likes.splice(idx, 1);
    await post.save();
    res.json({ likes: post.likes.length, liked: idx === -1 });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Upload cover image
app.post('/api/upload', auth, upload.single('cover'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

// ── Dashboard: my posts ──
app.get('/api/my/posts', auth, async (req, res) => {
  try {
    const posts = await Post.find({ authorId: req.user.id }).sort({ createdAt: -1 }).select('-content');
    const comments = await Comment.countDocuments({ postId: { $in: posts.map(p => p._id) } });
    res.json({ posts, comments });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Site-wide stats ──
app.get('/api/stats', async (req, res) => {
  try {
    const published = await Post.countDocuments({ status: 'published' });
    const posts = await Post.find({ status: 'published' }).select('views likes');
    const totalViews = posts.reduce((s, p) => s + p.views, 0);
    const totalLikes = posts.reduce((s, p) => s + p.likes.length, 0);
    const totalComments = await Comment.countDocuments();
    res.json({ posts: published, views: totalViews, likes: totalLikes, comments: totalComments });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ══════════════════════════════════════════════
// COMMENT ROUTES
// ══════════════════════════════════════════════

app.get('/api/posts/:id/comments', async (req, res) => {
  const comments = await Comment.find({ postId: req.params.id }).sort({ createdAt: -1 });
  res.json(comments);
});

app.post('/api/posts/:id/comments', async (req, res) => {
  try {
    const { name, email, text } = req.body;
    if (!name || !text) return res.status(400).json({ error: 'Name and comment required' });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const comment = await Comment.create({ postId: req.params.id, name, email, text });
    res.json(comment);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/comments/:id', auth, adminOnly, async (req, res) => {
  await Comment.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// ══════════════════════════════════════════════
// ADMIN ROUTES
// ══════════════════════════════════════════════

app.get('/api/admin/stats', auth, adminOnly, async (req, res) => {
  try {
    const published = await Post.countDocuments({ status: 'published' });
    const drafts    = await Post.countDocuments({ status: 'draft' });
    const posts     = await Post.find().select('views');
    const totalViews = posts.reduce((s, p) => s + p.views, 0);
    const users     = await User.countDocuments();
    const comments  = await Comment.countDocuments();
    res.json({ published, drafts, views: totalViews, users, comments });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/admin/users', auth, adminOnly, async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json(users);
});

app.delete('/api/admin/users/:id', auth, adminOnly, async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });
  await User.findByIdAndDelete(req.params.id);
  await Post.deleteMany({ authorId: req.params.id });
  res.json({ success: true });
});

app.get('/api/admin/posts', auth, adminOnly, async (req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 }).select('-content');
  res.json(posts);
});

app.patch('/api/admin/users/:id/role', auth, adminOnly, async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select('-password');
  res.json(user);
});

// ── Serve SPA ──
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`🚀 NEXUS running at http://localhost:${PORT}`));
