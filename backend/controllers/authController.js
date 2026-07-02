const jwt = require('jsonwebtoken');
const User = require('../models/User');

const genToken = (id) => jwt.sign({ userId: id }, process.env.JWT_SECRET || 'pixora_secret', { expiresIn: '7d' });

const safeUser = (user) => ({
  _id: user._id, username: user.username, email: user.email,
  fullName: user.fullName, avatar: user.avatar, bio: user.bio,
  website: user.website, followers: user.followers, following: user.following,
  savedPosts: user.savedPosts, isVerified: user.isVerified, isPrivate: user.isPrivate
});

exports.register = async (req, res, next) => {
  try {
    const { username, email, password, fullName } = req.body;
    if (!username || !email || !password) return res.status(400).json({ message: 'All fields are required' });
    const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (exists) return res.status(400).json({ message: exists.email === email.toLowerCase() ? 'Email already in use' : 'Username taken' });
    const user = await User.create({ username, email: email.toLowerCase(), password, fullName });
    res.status(201).json({ message: 'Account created!', token: genToken(user._id), user: safeUser(user) });
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) return res.status(400).json({ message: 'All fields are required' });
    const user = await User.findOne({ $or: [{ email: identifier.toLowerCase() }, { username: identifier }] })
      .populate('followers following', '_id username avatar fullName isVerified');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    res.json({ message: 'Welcome back!', token: genToken(user._id), user: safeUser(user) });
  } catch (err) { next(err); }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password')
      .populate('followers following', '_id username avatar fullName isVerified');
    res.json(user);
  } catch (err) { next(err); }
};
