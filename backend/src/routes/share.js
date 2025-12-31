const express = require('express');
const router = express.Router();
const shareController = require('../controllers/shareController');
const { authenticate } = require('../middleware/auth');
const { createShareValidation, uuidParamValidation, paginationValidation } = require('../utils/validators');

// Public route for accessing shared files
router.get('/:token', shareController.accessSharedFile);
router.get('/:token/info', shareController.getSharedFileInfo);

// Protected routes
router.use(authenticate);
router.post('/create', createShareValidation, shareController.createShareLink);
router.get('/', paginationValidation, shareController.listShareLinks);
router.put('/:id', uuidParamValidation, shareController.updateShareLink);
router.delete('/:id', uuidParamValidation, shareController.revokeShareLink);

module.exports = router;
