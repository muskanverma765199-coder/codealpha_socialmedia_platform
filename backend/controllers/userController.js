const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const { processAvatar, uuidv4 } = require('../config/multer');
const path = require('path');
const fs = require('fs');

exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findOne({ username: req.params.username }).select('-password -email')
      .populate('followers following', '_id username avatar fullName isVerified');
    if (!user) return res.status(404).json({ message: 'User not found' });
    const posts = await Post.find({ author: user._id }).sort({ createdAt: -1 })
      .select('_id mediaUrl mediaType likes comments aspectRatio createdAt');
    res.json({ user, posts, postCount: posts.length });
  } catch (err) { next(err); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { fullName, bio, website, isPrivate } = req.body;
    const update = { fullName, bio, website, isPrivate };
    if (req.file) {
      const filename = `avatar_${uuidv4()}.jpg`;
      const filepath = path.join(__dirname, '../uploads/avatars', filename);
      await processAvatar(req.file.buffer, filepath);
      update.avatar = `/uploads/avatars/${filename}`;
      if (req.user.avatar && req.user.avatar.startsWith('/uploads')) {
        const old = path.join(__dirname, '..', req.user.avatar);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }
    }
    const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true, runValidators: true })
      .select('-password').populate('followers following', '_id username avatar');
    res.json({ message: 'Profile updated', user });
  } catch (err) { next(err); }
};

exports.toggleFollow = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.user._id.toString()) return res.status(400).json({ message: "Can't follow yourself" });
    const target = await User.findById(id);
    if (!target) return res.status(404).json({ message: 'User not found' });
    const isFollowing = req.user.following.map(String).includes(id);
    if (isFollowing) {
      await User.findByIdAndUpdate(req.user._id, { $pull: { following: id } });
      await User.findByIdAndUpdate(id, { $pull: { followers: req.user._id } });
      return res.json({ following: false, message: 'Unfollowed' });
    }
    await User.findByIdAndUpdate(req.user._id, { $addToSet: { following: id } });
    await User.findByIdAndUpdate(id, { $addToSet: { followers: req.user._id } });
    await Notification.create({ recipient: id, sender: req.user._id, type: 'follow' });
    if (req.io) req.io.emit(`notification:${id}`, { type: 'follow', sender: { _id: req.user._id, username: req.user.username, avatar: req.user.avatar } });
    res.json({ following: true, message: 'Followed' });
  } catch (err) { next(err); }
};

exports.getFollowers = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate('followers', '_id username avatar fullName isVerified');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user.followers);
  } catch (err) { next(err); }
};

exports.getFollowing = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate('following', '_id username avatar fullName isVerified');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user.following);
  } catch (err) { next(err); }
};

exports.searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);
    const users = await User.find({
      $or: [{ username: { $regex: q, $options: 'i' } }, { fullName: { $regex: q, $options: 'i' } }]
    }).select('_id username avatar fullName isVerified').limit(20);
    res.json(users);
  } catch (err) { next(err); }
};

exports.toggleSavePost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const isSaved = req.user.savedPosts.map(String).includes(postId);
    const op = isSaved ? { $pull: { savedPosts: postId } } : { $addToSet: { savedPosts: postId } };
    await User.findByIdAndUpdate(req.user._id, op);
    res.json({ saved: !isSaved });
  } catch (err) { next(err); }
};

exports.getSavedPosts = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'savedPosts', populate: { path: 'author', select: 'username avatar isVerified' }
    });
    res.json(user.savedPosts);
  } catch (err) { next(err); }
};
