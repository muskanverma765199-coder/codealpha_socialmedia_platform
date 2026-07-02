const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, maxlength: 500 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mediaUrl: { type: String, required: true },
  mediaType: { type: String, enum: ['image', 'video'], default: 'image' },
  caption: { type: String, maxlength: 2200, default: '' },
  tags: [{ type: String }],
  location: { type: String, default: '' },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [commentSchema],
  aspectRatio: { type: String, enum: ['square', 'portrait', 'landscape'], default: 'square' }
}, { timestamps: true });

postSchema.pre('save', function (next) {
  const matches = this.caption.match(/#(\w+)/g);
  this.tags = matches ? matches.map(t => t.slice(1).toLowerCase()) : [];
  next();
});

module.exports = mongoose.model('Post', postSchema);
