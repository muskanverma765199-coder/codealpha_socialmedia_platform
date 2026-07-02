const Post = require('../models/Post');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { processImage, uuidv4 } = require('../config/multer');
const path = require('path');
const fs = require('fs');

exports.createPost = async (req, res, next) => {
  try {
    const { caption, location, aspectRatio } = req.body;
    if (!req.file) return res.status(400).json({ message: 'Media file is required' });

    const isVideo = req.file.mimetype.startsWith('video/');
    let mediaUrl = '';

    if (isVideo) {
      // Store video directly
      const filename = `post_${uuidv4()}${path.extname(req.file.originalname)}`;
      const filepath = path.join(__dirname, '../uploads/posts', filename);
      fs.writeFileSync(filepath, req.file.buffer);
      mediaUrl = `/uploads/posts/${filename}`;
    } else {
      // Process image using sharp
      const filename = `post_${uuidv4()}.jpg`;
      const filepath = path.join(__dirname, '../uploads/posts', filename);
      
      let width = 1080;
      let height = 1080;
      if (aspectRatio === 'portrait') {
        height = 1350;
      } else if (aspectRatio === 'landscape') {
        height = 608;
      }
      
      await processImage(req.file.buffer, filepath, { width, height });
      mediaUrl = `/uploads/posts/${filename}`;
    }

    const post = await Post.create({
      author: req.user._id,
      mediaUrl,
      mediaType: isVideo ? 'video' : 'image',
      caption,
      location,
      aspectRatio: aspectRatio || 'square'
    });

    await User.findByIdAndUpdate(req.user._id, { $push: { posts: post._id } });

    const populatedPost = await Post.findById(post._id).populate('author', 'username avatar fullName isVerified');
    res.status(201).json({ message: 'Post uploaded successfully', post: populatedPost });
  } catch (err) { next(err); }
};

exports.getFeed = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Followed users + user themselves
    const authorIds = [...req.user.following, req.user._id];

    const posts = await Post.find({ author: { $in: authorIds } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'username avatar fullName isVerified')
      .populate('comments.author', 'username avatar isVerified');

    res.json(posts);
  } catch (err) { next(err); }
};

exports.getExplore = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    const posts = await Post.find({ author: { $ne: req.user._id } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'username avatar fullName isVerified');

    res.json(posts);
  } catch (err) { next(err); }
};

exports.getPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username avatar fullName isVerified')
      .populate('comments.author', 'username avatar isVerified');
    if (!post) return res.status(404).json({ message: 'Post not found' });
    res.json(post);
  } catch (err) { next(err); }
};

exports.deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Unlink file
    if (post.mediaUrl.startsWith('/uploads')) {
      const file = path.join(__dirname, '..', post.mediaUrl);
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }

    await Post.findByIdAndDelete(post._id);
    await User.findByIdAndUpdate(post.author, { $pull: { posts: post._id } });

    res.json({ message: 'Post deleted successfully' });
  } catch (err) { next(err); }
};

exports.toggleLike = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const isLiked = post.likes.includes(req.user._id);
    const update = isLiked ? { $pull: { likes: req.user._id } } : { $addToSet: { likes: req.user._id } };
    
    const updatedPost = await Post.findByIdAndUpdate(post._id, update, { new: true })
      .populate('author', 'username avatar fullName isVerified');

    if (!isLiked && post.author.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: post.author,
        sender: req.user._id,
        type: 'like',
        post: post._id,
        message: 'liked your post'
      });
      if (req.io) {
        req.io.emit(`notification:${post.author}`, {
          type: 'like',
          sender: { _id: req.user._id, username: req.user.username, avatar: req.user.avatar },
          post: post._id
        });
      }
    }

    res.json({ liked: !isLiked, likesCount: updatedPost.likes.length, post: updatedPost });
  } catch (err) { next(err); }
};

exports.addComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ message: 'Comment text is required' });

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = { author: req.user._id, text };
    post.comments.push(comment);
    await post.save();

    const populatedPost = await Post.findById(post._id)
      .populate('author', 'username avatar fullName isVerified')
      .populate('comments.author', 'username avatar isVerified');

    const addedComment = populatedPost.comments[populatedPost.comments.length - 1];

    if (post.author.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: post.author,
        sender: req.user._id,
        type: 'comment',
        post: post._id,
        message: `commented: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`
      });
      if (req.io) {
        req.io.emit(`notification:${post.author}`, {
          type: 'comment',
          sender: { _id: req.user._id, username: req.user.username, avatar: req.user.avatar },
          post: post._id,
          commentText: text
        });
      }
    }

    res.status(201).json({ message: 'Comment added', comment: addedComment, post: populatedPost });
  } catch (err) { next(err); }
};

exports.deleteComment = async (req, res, next) => {
  try {
    const { postId, commentId } = req.params;
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });

    if (comment.author.toString() !== req.user._id.toString() && post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    comment.deleteOne();
    await post.save();

    res.json({ message: 'Comment deleted successfully' });
  } catch (err) { next(err); }
};
