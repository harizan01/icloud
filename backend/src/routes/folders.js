const express = require('express');
const router = express.Router();
const folderController = require('../controllers/folderController');
const { authenticate } = require('../middleware/auth');
const { createFolderValidation, updateFolderValidation, uuidParamValidation } = require('../utils/validators');

// All routes require authentication
router.use(authenticate);

// Folder operations
router.post('/', createFolderValidation, folderController.createFolder);
router.get('/', folderController.listFolders);
router.get('/tree', folderController.getFolderTree);
router.get('/:id', uuidParamValidation, folderController.getFolderContents);
router.put('/:id', updateFolderValidation, folderController.updateFolder);
router.delete('/:id', uuidParamValidation, folderController.deleteFolder);

module.exports = router;
