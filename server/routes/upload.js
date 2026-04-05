const express = require('express');
const router = express.Router();
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { protect } = require('../middleware/auth');
const PLANS = require('../config/plans');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Use memory storage for multer (upload to Cloudinary from buffer)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB max (plan-specific check below)
  fileFilter: (req, file, cb) => {
    const allowed = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf', 'text/plain', 'text/csv',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('File type not supported'), false);
  }
});

// Upload file to Cloudinary
const uploadToCloudinary = (buffer, filename, mimetype) => {
  return new Promise((resolve, reject) => {
    const resourceType = mimetype.startsWith('image/') ? 'image' : 'raw';
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'nexus-ai/uploads',
        resource_type: resourceType,
        public_id: `${Date.now()}_${filename.replace(/[^a-zA-Z0-9.]/g, '_')}`
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    uploadStream.end(buffer);
  });
};

// @POST /api/upload - Upload file
router.post('/', protect, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file provided.' });
    }

    // Check plan file upload permission
    const effectivePlan = req.user.getEffectivePlan();
    const planConfig = PLANS[effectivePlan];

    if (!planConfig.fileUpload) {
      return res.status(403).json({
        success: false,
        message: 'File uploads require a paid plan.',
        code: 'PLAN_LIMIT',
        upgradeRequired: true
      });
    }

    // Check file size against plan limit
    const maxSizeBytes = planConfig.maxFileSize * 1024 * 1024;
    if (req.file.size > maxSizeBytes) {
      return res.status(400).json({
        success: false,
        message: `File size exceeds your plan limit of ${planConfig.maxFileSize}MB.`
      });
    }

    // Upload to Cloudinary
    const result = await uploadToCloudinary(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    // Get base64 for inline AI processing (images only)
    let base64 = null;
    if (req.file.mimetype.startsWith('image/')) {
      base64 = req.file.buffer.toString('base64');
    }

    res.json({
      success: true,
      data: {
        url: result.secure_url,
        publicId: result.public_id,
        type: req.file.mimetype.startsWith('image/') ? 'image' : 'file',
        name: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype,
        base64 // for immediate AI use
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;