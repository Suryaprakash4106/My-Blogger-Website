const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  excerpt: { type: String, default: '', maxlength: 300 },
  content: { type: String, required: true, maxlength: 100000 },
  author: { type: String, required: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, default: 'General', enum: ['Technology', 'Design', 'Science', 'Culture', 'AI', 'Life', 'Startup', 'Philosophy', 'General'] },
  tags: [{ type: String, trim: true, maxlength: 30 }],
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  coverImage: { type: String, default: '' },
  views: { type: Number, default: 0 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

module.exports = mongoose.model('Post', postSchema);
