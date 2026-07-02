const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const { auth } = require('../middleware/auth');
const { upload } = require('../config/multer');

router.post('/', auth, upload.single('media'), postController.createPost);
router.get('/feed', auth, postController.getFeed);
router.get('/explore', auth, postController.getExplore);
router.get('/:id', auth, postController.getPost);
router.delete('/:id', auth, postController.deletePost);
router.post('/:id/like', auth, postController.toggleLike);

// Comments
router.post('/:id/comments', auth, postController.addComment);
router.delete('/:postId/comments/:commentId', auth, postController.deleteComment);

module.exports = router;
