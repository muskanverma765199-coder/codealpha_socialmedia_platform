const Story = require('../models/Story');
const User = require('../models/User');
const { processStory, uuidv4 } = require('../config/multer');
const path = require('path');
const fs = require('fs');

exports.createStory = async (req, res, next) => {
  try {
    const { caption } = req.body;
    if (!req.file) return res.status(400).json({ message: 'Media file is required for stories' });

    const isVideo = req.file.mimetype.startsWith('video/');
    let mediaUrl = '';

    if (isVideo) {
      const filename = `story_${uuidv4()}${path.extname(req.file.originalname)}`;
      const filepath = path.join(__dirname, '../uploads/stories', filename);
      fs.writeFileSync(filepath, req.file.buffer);
      mediaUrl = `/uploads/stories/${filename}`;
    } else {
      const filename = `story_${uuidv4()}.jpg`;
      const filepath = path.join(__dirname, '../uploads/stories', filename);
      await processStory(req.file.buffer, filepath);
      mediaUrl = `/uploads/stories/${filename}`;
    }

    const story = await Story.create({
      author: req.user._id,
      mediaUrl,
      mediaType: isVideo ? 'video' : 'image',
      caption: caption || ''
    });

    const populated = await Story.findById(story._id).populate('author', 'username avatar isVerified');
    res.status(201).json({ message: 'Story created', story: populated });
  } catch (err) { next(err); }
};

exports.getStoriesFeed = async (req, res, next) => {
  try {
    // Current user + following
    const activeIds = [...req.user.following, req.user._id];

    // Find active non-expired stories
    const stories = await Story.find({
      author: { $in: activeIds },
      expiresAt: { $gt: new Date() }
    })
    .sort({ createdAt: -1 })
    .populate('author', 'username avatar isVerified');

    // Group stories by user (author) for Instagram style UI
    const grouped = {};
    stories.forEach(story => {
      const authorId = story.author._id.toString();
      if (!grouped[authorId]) {
        grouped[authorId] = {
          author: story.author,
          stories: []
        };
      }
      grouped[authorId].stories.push(story);
    });

    res.json(Object.values(grouped));
  } catch (err) { next(err); }
};

exports.viewStory = async (req, res, next) => {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ message: 'Story not found or expired' });

    const alreadyViewed = story.viewers.some(v => v.user.toString() === req.user._id.toString());
    if (!alreadyViewed) {
      story.viewers.push({ user: req.user._id });
      await story.save();
    }
    res.json({ message: 'Story viewed' });
  } catch (err) { next(err); }
};

exports.deleteStory = async (req, res, next) => {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ message: 'Story not found' });

    if (story.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (story.mediaUrl.startsWith('/uploads')) {
      const filepath = path.join(__dirname, '..', story.mediaUrl);
      if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
    }

    await Story.findByIdAndDelete(story._id);
    res.json({ message: 'Story deleted successfully' });
  } catch (err) { next(err); }
};
