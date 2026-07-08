const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_SIZE = 8 * 1024 * 1024; // 8MB

function makeStorage(subdir) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(__dirname, '..', 'uploads', subdir));
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      const name = crypto.randomBytes(16).toString('hex') + ext;
      cb(null, name);
    },
  });
}

function fileFilter(req, file, cb) {
  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    return cb(new Error('Only image files (jpeg, png, gif, webp) are allowed.'));
  }
  cb(null, true);
}

const uploadChatImage = multer({
  storage: makeStorage('chat'),
  fileFilter,
  limits: { fileSize: MAX_SIZE },
});

const uploadAvatar = multer({
  storage: makeStorage('avatars'),
  fileFilter,
  limits: { fileSize: MAX_SIZE },
});

// Wraps a multer single-file middleware so upload errors (wrong file type,
// too large, etc.) come back as JSON instead of falling through to the
// HTML error page - these endpoints are only ever called via fetch().
function singleUploadJson(uploader, fieldName) {
  const handler = uploader.single(fieldName);
  return (req, res, next) => {
    handler(req, res, (err) => {
      if (err) {
        const message =
          err.code === 'LIMIT_FILE_SIZE' ? 'Image must be smaller than 8MB.' : err.message;
        return res.status(400).json({ error: message || 'Upload failed.' });
      }
      next();
    });
  };
}

module.exports = { uploadChatImage, uploadAvatar, singleUploadJson };

