const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { auth } = require('../middleware/auth');
const { upload } = require('../config/multer');

router.get('/search', auth, userController.searchUsers);
router.get('/saved', auth, userController.getSavedPosts);
router.post('/save/:postId', auth, userController.toggleSavePost);
router.get('/:username', auth, userController.getProfile);
router.put('/profile', auth, upload.single('avatar'), userController.updateProfile);
router.post('/:id/follow', auth, userController.toggleFollow);
router.get('/:id/followers', auth, userController.getFollowers);
router.get('/:id/following', auth, userController.getFollowing);

module.exports = router;
