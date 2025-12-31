const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');

// Configure multer for memory storage (we'll upload directly to S3)
const storage = multer.memoryStorage();

// File filter function
const fileFilter = (req, file, cb) => {
    // If all file types are allowed
    if (config.upload.allowedFileTypes === '*') {
        return cb(null, true);
    }

    // Check against allowed file types
    const allowedTypes = config.upload.allowedFileTypes.split(',').map(t => t.trim().toLowerCase());
    const fileExt = path.extname(file.originalname).toLowerCase().slice(1);
    const mimeType = file.mimetype.toLowerCase();

    if (allowedTypes.includes(fileExt) || allowedTypes.includes(mimeType)) {
        return cb(null, true);
    }

    cb(new Error(`File type not allowed. Allowed types: ${config.upload.allowedFileTypes}`), false);
};

// Create multer upload instance
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: config.upload.maxFileSize,
        files: 10, // Maximum 10 files per upload
    },
});

// Middleware for single file upload
const uploadSingle = upload.single('file');

// Middleware for multiple file upload
const uploadMultiple = upload.array('files', 10);

// Error handling wrapper for multer
const handleUploadError = (uploadMiddleware) => {
    return (req, res, next) => {
        uploadMiddleware(req, res, (err) => {
            if (err instanceof multer.MulterError) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400).json({
                        success: false,
                        message: `File too large. Maximum size is ${Math.round(config.upload.maxFileSize / (1024 * 1024 * 1024))}GB`,
                    });
                }
                if (err.code === 'LIMIT_FILE_COUNT') {
                    return res.status(400).json({
                        success: false,
                        message: 'Too many files. Maximum 10 files per upload.',
                    });
                }
                return res.status(400).json({
                    success: false,
                    message: err.message,
                });
            }

            if (err) {
                return res.status(400).json({
                    success: false,
                    message: err.message,
                });
            }

            next();
        });
    };
};

/**
 * Generate a unique filename with the original extension
 */
const generateUniqueFilename = (originalFilename) => {
    const ext = path.extname(originalFilename);
    return `${uuidv4()}${ext}`;
};

/**
 * Sanitize filename to prevent path traversal
 */
const sanitizeFilename = (filename) => {
    // Remove path separators and null bytes
    return filename
        .replace(/[/\\]/g, '')
        .replace(/\0/g, '')
        .trim();
};

/**
 * Get file extension from filename
 */
const getFileExtension = (filename) => {
    return path.extname(filename).toLowerCase().slice(1);
};

/**
 * Get MIME type category for storage breakdown
 */
const getMimeTypeCategory = (mimeType) => {
    if (!mimeType) return 'other';

    if (mimeType.startsWith('image/')) return 'images';
    if (mimeType.startsWith('video/')) return 'videos';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.startsWith('text/') ||
        mimeType === 'application/pdf' ||
        mimeType.includes('document') ||
        mimeType.includes('spreadsheet') ||
        mimeType.includes('presentation')) return 'documents';
    if (mimeType.includes('zip') ||
        mimeType.includes('tar') ||
        mimeType.includes('rar') ||
        mimeType.includes('compressed')) return 'archives';

    return 'other';
};

module.exports = {
    uploadSingle: handleUploadError(uploadSingle),
    uploadMultiple: handleUploadError(uploadMultiple),
    generateUniqueFilename,
    sanitizeFilename,
    getFileExtension,
    getMimeTypeCategory,
};
