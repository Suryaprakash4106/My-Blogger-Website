const router = require('express').Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');

router.get('/stats', async (_req, res, next) => {
  try {
    const [published, drafts, users, comments, posts] = await Promise.all([
      Post.countDocuments({ status: 'published' }), Post.countDocuments({ status: 'draft' }),
      User.countDocuments(), Comment.countDocuments(), Post.find().select('views')
    ]);
    return res.json({ published, drafts, users, comments, views: posts.reduce((sum, post) => sum + post.views, 0) });
  } catch (error) { return next(error); }
});
router.get('/users', async (_req, res, next) => {
  try { return res.json(await User.find().sort({ createdAt: -1 }).select('-password')); }
  catch (error) { return next(error); }
});
router.get('/posts', async (_req, res, next) => {
  try { return res.json(await Post.find().sort({ createdAt: -1 }).select('-content')); }
  catch (error) { return next(error); }
});
router.get('/comments', async (_req, res, next) => {
  try { return res.json(await Comment.find().sort({ createdAt: -1 }).limit(200)); }
  catch (error) { return next(error); }
});
router.delete('/comments/:id', async (req, res, next) => {
  try {
    const result = await Comment.findByIdAndDelete(req.params.id);
    return result ? res.json({ success: true }) : res.status(404).json({ error: 'Comment not found.' });
  } catch (error) { return next(error); }
});
router.patch('/users/:id/role', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'User not found.' });
    if (!['user', 'admin'].includes(req.body.role)) return res.status(400).json({ error: 'Choose a valid role.' });
    if (req.params.id === req.user.id && req.body.role !== 'admin') return res.status(400).json({ error: 'You cannot remove your own admin access.' });
    const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true, runValidators: true }).select('-password');
    return user ? res.json(user) : res.status(404).json({ error: 'User not found.' });
  } catch (error) { return next(error); }
});
router.delete('/users/:id', async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account here.' });
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const posts = await Post.find({ authorId: user._id }).select('_id');
    await Promise.all([Post.deleteMany({ authorId: user._id }), Comment.deleteMany({ postId: { $in: posts.map(post => post._id) } })]);
    return res.json({ success: true });
  } catch (error) { return next(error); }
});
router.delete('/comments/:id', async (req, res, next) => {
  try {
    const result = await Comment.findByIdAndDelete(req.params.id);
    return result ? res.json({ success: true }) : res.status(404).json({ error: 'Comment not found.' });
  } catch (error) { return next(error); }
});

module.exports = router;
