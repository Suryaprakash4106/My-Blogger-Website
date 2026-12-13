const router = require('express').Router();
const mongoose = require('mongoose');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { authenticate } = require('../middleware/auth');

const categories = ['Technology', 'Design', 'Science', 'Culture', 'AI', 'Life', 'Startup', 'Philosophy', 'General'];
const isAdmin = req => req.user?.role === 'admin';
const canEdit = (post, req) => isAdmin(req) || post.authorId.toString() === req.user?.id;

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(24, Math.max(1, Number.parseInt(req.query.limit, 10) || 9));
    const query = { status: 'published' };
    if (req.query.status && req.headers.authorization) {
      try {
        const jwt = require('jsonwebtoken');
        const user = jwt.verify(req.headers.authorization.replace(/^Bearer\s+/i, ''), process.env.JWT_SECRET);
        if (user.role === 'admin') query.status = req.query.status === 'all' ? { $in: ['draft', 'published'] } : req.query.status;
      } catch {}
    }
    if (req.query.category && req.query.category !== 'All') query.category = req.query.category;
    if (req.query.search) {
      const escaped = String(req.query.search).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [{ title: { $regex: escaped, $options: 'i' } }, { excerpt: { $regex: escaped, $options: 'i' } }, { content: { $regex: escaped, $options: 'i' } }];
    }
    const [posts, total] = await Promise.all([
      Post.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select('-content'),
      Post.countDocuments(query)
    ]);
    return res.json({ posts, total, page, pages: Math.ceil(total / limit) });
  } catch (error) { return next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Story not found.' });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Story not found.' });
    let viewer = null;
    if (req.headers.authorization) {
      try { viewer = require('jsonwebtoken').verify(req.headers.authorization.replace(/^Bearer\s+/i, ''), process.env.JWT_SECRET); } catch {}
    }
    if (post.status !== 'published' && (!viewer || !canEdit(post, { user: viewer }))) return res.status(404).json({ error: 'Story not found.' });
    if (post.status === 'published') { post.views += 1; await post.save(); }
    return res.json(post);
  } catch (error) { return next(error); }
});

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { title, excerpt = '', content, category = 'General', tags = '', status = 'draft', coverImage = '' } = req.body;
    if (typeof title !== 'string' || !title.trim() || typeof content !== 'string' || !content.trim()) return res.status(400).json({ error: 'A title and story content are required.' });
    if (!categories.includes(category)) return res.status(400).json({ error: 'Choose a valid category.' });
    const user = await require('../models/User').findById(req.user.id);
    if (!user) return res.status(401).json({ error: 'Account no longer exists.' });
    const post = await Post.create({ title: title.trim(), excerpt, content, category, tags: Array.isArray(tags) ? tags : String(tags).split(','), status: status === 'published' ? 'published' : 'draft', coverImage, author: `${user.firstName} ${user.lastName}`, authorId: user._id });
    return res.status(201).json(post);
  } catch (error) { return next(error); }
});

router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Story not found.' });
    if (!canEdit(post, req)) return res.status(403).json({ error: 'You cannot edit this story.' });
    const { title, excerpt, content, category, tags, status, coverImage } = req.body;
    if (title !== undefined) post.title = title;
    if (excerpt !== undefined) post.excerpt = excerpt;
    if (content !== undefined) post.content = content;
    if (category !== undefined) post.category = category;
    if (tags !== undefined) post.tags = Array.isArray(tags) ? tags : String(tags).split(',');
    if (status !== undefined) post.status = status;
    if (coverImage !== undefined) post.coverImage = coverImage;
    await post.save();
    return res.json(post);
  } catch (error) { return next(error); }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Story not found.' });
    if (!canEdit(post, req)) return res.status(403).json({ error: 'You cannot delete this story.' });
    await Promise.all([post.deleteOne(), Comment.deleteMany({ postId: post._id })]);
    return res.json({ success: true });
  } catch (error) { return next(error); }
});

router.post('/:id/like', authenticate, async (req, res, next) => {
  try {
    const post = await Post.findOne({ _id: req.params.id, status: 'published' });
    if (!post) return res.status(404).json({ error: 'Story not found.' });
    const found = post.likes.some(id => id.toString() === req.user.id);
    post.likes = found ? post.likes.filter(id => id.toString() !== req.user.id) : [...post.likes, req.user.id];
    await post.save();
    return res.json({ likes: post.likes.length, liked: !found });
  } catch (error) { return next(error); }
});

router.get('/:id/comments', async (req, res, next) => {
  try { return res.json(await Comment.find({ postId: req.params.id }).sort({ createdAt: -1 }).limit(100)); }
  catch (error) { return next(error); }
});
router.post('/:id/comments', async (req, res, next) => {
  try {
    const post = await Post.findOne({ _id: req.params.id, status: 'published' });
    if (!post) return res.status(404).json({ error: 'Story not found.' });
    const { name, email = '', text } = req.body;
    if (typeof name !== 'string' || !name.trim() || typeof text !== 'string' || !text.trim()) return res.status(400).json({ error: 'Name and comment are required.' });
    return res.status(201).json(await Comment.create({ postId: post._id, name, email, text }));
  } catch (error) { return next(error); }
});

module.exports = router;
