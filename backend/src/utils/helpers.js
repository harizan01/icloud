const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

/**
 * Generate a random share token
 */
const generateShareToken = () => {
    return crypto.randomBytes(32).toString('base64url');
};

/**
 * Format file size to human readable string
 */
const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Parse sort parameter
 * Format: "field:direction" (e.g., "created_at:desc")
 */
const parseSort = (sortParam, allowedFields = ['created_at', 'original_filename', 'file_size']) => {
    if (!sortParam) {
        return { field: 'created_at', direction: 'DESC' };
    }

    const [field, direction] = sortParam.split(':');

    if (!allowedFields.includes(field)) {
        return { field: 'created_at', direction: 'DESC' };
    }

    const validDirection = ['asc', 'desc'].includes(direction?.toLowerCase())
        ? direction.toUpperCase()
        : 'DESC';

    return { field, direction: validDirection };
};

/**
 * Build pagination response
 */
const paginationResponse = (data, page, limit, total) => {
    const totalPages = Math.ceil(total / limit);

    return {
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
        },
    };
};

/**
 * Calculate folder path from parent folders
 */
const buildFolderPath = async (db, parentFolderId, folderName) => {
    if (!parentFolderId) {
        return `/${folderName}`;
    }

    const result = await db.query(
        'SELECT path FROM folders WHERE id = $1',
        [parentFolderId]
    );

    if (result.rows.length === 0) {
        return `/${folderName}`;
    }

    return `${result.rows[0].path}/${folderName}`;
};

/**
 * Check if user has enough storage space
 */
const hasStorageSpace = (user, fileSize) => {
    return (user.storage_used + fileSize) <= user.storage_limit;
};

/**
 * Calculate remaining storage
 */
const getRemainingStorage = (user) => {
    return Math.max(0, user.storage_limit - user.storage_used);
};

/**
 * Get storage percentage used
 */
const getStoragePercentage = (user) => {
    return Math.round((user.storage_used / user.storage_limit) * 100);
};

module.exports = {
    generateShareToken,
    formatFileSize,
    parseSort,
    paginationResponse,
    buildFolderPath,
    hasStorageSpace,
    getRemainingStorage,
    getStoragePercentage,
};
