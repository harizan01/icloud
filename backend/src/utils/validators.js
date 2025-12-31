const { body, param, query, validationResult } = require('express-validator');

/**
 * Validation middleware that checks for validation errors
 */
const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array().map(err => ({
                field: err.path,
                message: err.msg,
            })),
        });
    }

    next();
};

/**
 * User registration validation
 */
const registerValidation = [
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters long')
        .matches(/[a-z]/)
        .withMessage('Password must contain at least one lowercase letter')
        .matches(/[A-Z]/)
        .withMessage('Password must contain at least one uppercase letter')
        .matches(/[0-9]/)
        .withMessage('Password must contain at least one number'),
    body('name')
        .optional()
        .isLength({ min: 1, max: 255 })
        .withMessage('Name must be between 1 and 255 characters')
        .trim(),
    validate,
];

/**
 * User login validation
 */
const loginValidation = [
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
    body('password')
        .notEmpty()
        .withMessage('Password is required'),
    validate,
];

/**
 * Folder creation validation
 */
const createFolderValidation = [
    body('name')
        .notEmpty()
        .withMessage('Folder name is required')
        .isLength({ min: 1, max: 255 })
        .withMessage('Folder name must be between 1 and 255 characters')
        .matches(/^[^/\\:*?"<>|]+$/)
        .withMessage('Folder name contains invalid characters')
        .trim(),
    body('parentFolderId')
        .optional()
        .isUUID()
        .withMessage('Invalid parent folder ID'),
    validate,
];

/**
 * File update validation
 */
const updateFileValidation = [
    param('id')
        .isUUID()
        .withMessage('Invalid file ID'),
    body('name')
        .optional()
        .isLength({ min: 1, max: 255 })
        .withMessage('File name must be between 1 and 255 characters')
        .matches(/^[^/\\:*?"<>|]+$/)
        .withMessage('File name contains invalid characters')
        .trim(),
    body('folderId')
        .optional()
        .custom((value) => {
            if (value === null || value === '') return true;
            // Check if it's a valid UUID
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
            return uuidRegex.test(value);
        })
        .withMessage('Invalid folder ID'),
    validate,
];

/**
 * Folder update validation
 */
const updateFolderValidation = [
    param('id')
        .isUUID()
        .withMessage('Invalid folder ID'),
    body('name')
        .optional()
        .isLength({ min: 1, max: 255 })
        .withMessage('Folder name must be between 1 and 255 characters')
        .matches(/^[^/\\:*?"<>|]+$/)
        .withMessage('Folder name contains invalid characters')
        .trim(),
    body('parentFolderId')
        .optional()
        .custom((value) => {
            if (value === null || value === '') return true;
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
            return uuidRegex.test(value);
        })
        .withMessage('Invalid parent folder ID'),
    validate,
];

/**
 * Share link creation validation
 */
const createShareValidation = [
    body('fileId')
        .isUUID()
        .withMessage('Invalid file ID'),
    body('expiresAt')
        .optional()
        .isISO8601()
        .withMessage('Invalid expiration date format'),
    body('password')
        .optional()
        .isLength({ min: 4 })
        .withMessage('Share password must be at least 4 characters'),
    body('maxDownloads')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Max downloads must be a positive integer'),
    validate,
];

/**
 * UUID parameter validation
 */
const uuidParamValidation = [
    param('id')
        .isUUID()
        .withMessage('Invalid ID format'),
    validate,
];

/**
 * Pagination query validation
 */
const paginationValidation = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer')
        .toInt(),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100')
        .toInt(),
    query('sort')
        .optional()
        .matches(/^[a-z_]+:(asc|desc)$/i)
        .withMessage('Invalid sort format. Use field:direction (e.g., created_at:desc)'),
    validate,
];

module.exports = {
    validate,
    registerValidation,
    loginValidation,
    createFolderValidation,
    updateFileValidation,
    updateFolderValidation,
    createShareValidation,
    uuidParamValidation,
    paginationValidation,
};
