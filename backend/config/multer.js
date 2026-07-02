const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');

['./uploads/posts', './uploads/avatars', './uploads/stories'].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp|mp4|mov|webm/;
  if (allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only images and videos are allowed'));
  }
};

const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 }, fileFilter });

const processImage = async (buffer, outputPath, opts = {}) => {
  const { width = 1080, height = 1080, fit = 'cover', quality = 85 } = opts;
  await sharp(buffer).resize(width, height, { fit, position: 'center' }).jpeg({ quality }).toFile(outputPath);
};

const processAvatar = async (buffer, outputPath) => {
  await sharp(buffer).resize(300, 300, { fit: 'cover', position: 'center' }).jpeg({ quality: 90 }).toFile(outputPath);
};

const processStory = async (buffer, outputPath) => {
  await sharp(buffer).resize(1080, 1920, { fit: 'contain', background: { r: 0, g: 0, b: 0 } }).jpeg({ quality: 85 }).toFile(outputPath);
};

module.exports = { upload, processImage, processAvatar, processStory, uuidv4 };
