const multer = require('multer');
const path = require('path');
const { StoredImage } = require('../models');

const IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const VIDEO_EXT = ['.mp4', '.webm', '.mov', '.m4v'];

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  // 'video' (the floating corner clip) is video-only. 'images' (the main gallery) also
  // accepts video files mixed in — e.g. a testimonial clip alongside product photos.
  const allowed = file.fieldname === 'video' ? VIDEO_EXT : [...IMAGE_EXT, ...VIDEO_EXT];
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(file.fieldname === 'video' ? 'Only mp4/webm/mov video files are allowed' : 'Only image or video files are allowed'));
  }
};

// Store uploaded bytes in memory first, then persist them into MySQL (`stored_images`)
// so uploaded files never vanish on ephemeral container redeploys.
// 60MB covers a short product demo clip; images stay far under this.
const multerInstance = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 60 * 1024 * 1024 },
});

function collectFiles(req) {
  if (req.file) return [req.file];
  if (Array.isArray(req.files)) return req.files;
  if (req.files && typeof req.files === 'object') return Object.values(req.files).flat();
  return [];
}

function persistFiles(middleware) {
  return (req, res, next) => {
    middleware(req, res, async (err) => {
      if (err) return next(err);
      try {
        const files = collectFiles(req);
        if (files.length) {
          const records = files.map((file, idx) => {
            const ext = path.extname(file.originalname).toLowerCase();
            const filename = `${Date.now()}-${idx}-${Math.round(Math.random() * 1e9)}${ext}`;
            file.filename = filename;
            return {
              filename,
              mimeType: file.mimetype || 'application/octet-stream',
              data: file.buffer,
              size: file.size || file.buffer.length,
            };
          });
          await StoredImage.bulkCreate(records);
        }
        return next();
      } catch (dbErr) {
        return next(dbErr);
      }
    });
  };
}

function extractStoredFilename(url) {
  if (typeof url !== 'string') return null;
  const match = url.match(/^\/uploads\/products\/([^/]+)$/);
  return match ? match[1] : null;
}

async function deleteStoredImagesByUrls(urls) {
  const filenames = (Array.isArray(urls) ? urls : [urls])
    .map(extractStoredFilename)
    .filter(Boolean);
  if (!filenames.length) return;
  try {
    await StoredImage.destroy({ where: { filename: filenames } });
  } catch (err) {
    console.warn('Failed to clean up stored images:', err.message);
  }
}

module.exports = {
  single: (fieldName) => persistFiles(multerInstance.single(fieldName)),
  array: (fieldName, maxCount) => persistFiles(multerInstance.array(fieldName, maxCount)),
  fields: (fieldsSpec) => persistFiles(multerInstance.fields(fieldsSpec)),
  deleteStoredImagesByUrls,
};
