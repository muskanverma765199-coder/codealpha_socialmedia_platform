const express = require('express');
const router = express.Router();
const storyController = require('../controllers/storyController');
const { auth } = require('../middleware/auth');
const { upload } = require('../config/multer');

router.post('/', auth, upload.single('media'), storyController.createStory);
router.get('/feed', auth, storyController.getStoriesFeed);
router.post('/:id/view', auth, storyController.viewStory);
router.delete('/:id', auth, storyController.deleteStory);

module.exports = router;
