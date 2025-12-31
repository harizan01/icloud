const express = require('express');
const router = express.Router();
const storageController = require('../controllers/storageController');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

// Storage stats
router.get('/usage', storageController.getStorageUsage);
router.get('/breakdown', storageController.getStorageBreakdown);
router.get('/recent', storageController.getRecentFiles);
router.get('/stats', storageController.getDashboardStats);

module.exports = router;
