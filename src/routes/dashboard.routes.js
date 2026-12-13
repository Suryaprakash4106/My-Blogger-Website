const router = require('express').Router();
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { authenticate } = require('../middleware/auth');

router.get('/my/posts', authenticate, async (req, res, next) => {
  try {
    const posts = await Post.find({ authorId: req.user.id }).sort({ updatedAt: -1 }).select('-content');
    const comments = await Comment.countDocuments({ postId: { $in: posts.map(post => post._id) } });
    return res.json({ posts, comments });
  } catch (error) { return next(error); }
});

router.get('/stats', async (_req, res, next) => {
  try {
    const posts = await Post.find({ status: 'published' }).select('views likes');
    const comments = await Comment.countDocuments();
    return res.json({ posts: posts.length, views: posts.reduce((sum, post) => sum + post.views, 0), likes: posts.reduce((sum, post) => sum + post.likes.length, 0), comments });
  } catch (error) { return next(error); }
});

module.exports = router;
