const express = require('express');
const router = express.Router();
const fileController = require('../controllers/fileController');
const { authenticate } = require('../middleware/auth');
const { uploadSingle, uploadMultiple } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiter');
const { uuidParamValidation, updateFileValidation, paginationValidation } = require('../utils/validators');

// All routes require authentication
router.use(authenticate);

// File operations
router.post('/upload', uploadLimiter, uploadMultiple, fileController.uploadFile);
router.get('/', paginationValidation, fileController.listFiles);
router.get('/trash', paginationValidation, fileController.getTrash);
router.delete('/trash', fileController.emptyTrash);

// Single file operations
router.get('/:id', uuidParamValidation, fileController.getFile);
router.get('/:id/download', uuidParamValidation, fileController.downloadFile);
router.put('/:id', updateFileValidation, fileController.updateFile);
router.delete('/:id', uuidParamValidation, fileController.deleteFile);
router.delete('/:id/permanent', uuidParamValidation, fileController.permanentDeleteFile);
router.post('/:id/copy', uuidParamValidation, fileController.copyFile);
router.post('/restore/:id', uuidParamValidation, fileController.restoreFile);

module.exports = router;
