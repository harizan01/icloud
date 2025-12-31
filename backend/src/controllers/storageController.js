const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatFileSize, getStoragePercentage, getRemainingStorage } = require('../utils/helpers');
const { getMimeTypeCategory } = require('../middleware/upload');

/**
 * Get storage usage statistics
 * GET /api/storage/usage
 */
const getStorageUsage = asyncHandler(async (req, res) => {
    const user = req.user;

    res.json({
        success: true,
        data: {
            used: parseInt(user.storage_used),
            usedFormatted: formatFileSize(parseInt(user.storage_used)),
            limit: parseInt(user.storage_limit),
            limitFormatted: formatFileSize(parseInt(user.storage_limit)),
            remaining: getRemainingStorage(user),
            remainingFormatted: formatFileSize(getRemainingStorage(user)),
            percentage: getStoragePercentage(user),
        },
    });
});

/**
 * Get storage breakdown by file type
 * GET /api/storage/breakdown
 */
const getStorageBreakdown = asyncHandler(async (req, res) => {
    // Get file breakdown by mime type
    const result = await db.query(
        `SELECT mime_type, COUNT(*) as count, SUM(file_size) as total_size
     FROM files WHERE user_id = $1 AND is_deleted = FALSE
     GROUP BY mime_type`,
        [req.user.id]
    );

    // Categorize by type
    const categories = {
        images: { count: 0, size: 0 },
        videos: { count: 0, size: 0 },
        audio: { count: 0, size: 0 },
        documents: { count: 0, size: 0 },
        archives: { count: 0, size: 0 },
        other: { count: 0, size: 0 },
    };

    result.rows.forEach(row => {
        const category = getMimeTypeCategory(row.mime_type);
        categories[category].count += parseInt(row.count);
        categories[category].size += parseInt(row.total_size);
    });

    // Format response
    const breakdown = Object.entries(categories).map(([name, data]) => ({
        category: name,
        count: data.count,
        size: data.size,
        sizeFormatted: formatFileSize(data.size),
        percentage: req.user.storage_used > 0
            ? Math.round((data.size / parseInt(req.user.storage_used)) * 100)
            : 0,
    }));

    // Get trash size
    const trashResult = await db.query(
        'SELECT COALESCE(SUM(file_size), 0) as total_size, COUNT(*) as count FROM files WHERE user_id = $1 AND is_deleted = TRUE',
        [req.user.id]
    );

    res.json({
        success: true,
        data: {
            breakdown,
            trash: {
                count: parseInt(trashResult.rows[0].count),
                size: parseInt(trashResult.rows[0].total_size),
                sizeFormatted: formatFileSize(parseInt(trashResult.rows[0].total_size)),
            },
            totals: {
                used: parseInt(req.user.storage_used),
                usedFormatted: formatFileSize(parseInt(req.user.storage_used)),
                limit: parseInt(req.user.storage_limit),
                limitFormatted: formatFileSize(parseInt(req.user.storage_limit)),
                percentage: getStoragePercentage(req.user),
            },
        },
    });
});

/**
 * Get recent files
 * GET /api/storage/recent
 */
const getRecentFiles = asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 10;

    const result = await db.query(
        `SELECT id, original_filename, file_size, mime_type, folder_id, created_at
     FROM files WHERE user_id = $1 AND is_deleted = FALSE
     ORDER BY created_at DESC
     LIMIT $2`,
        [req.user.id, limit]
    );

    const files = result.rows.map(file => ({
        id: file.id,
        filename: file.original_filename,
        size: parseInt(file.file_size),
        sizeFormatted: formatFileSize(parseInt(file.file_size)),
        mimeType: file.mime_type,
        category: getMimeTypeCategory(file.mime_type),
        folderId: file.folder_id,
        createdAt: file.created_at,
    }));

    res.json({
        success: true,
        data: {
            files,
        },
    });
});

/**
 * Get dashboard stats
 * GET /api/storage/stats
 */
const getDashboardStats = asyncHandler(async (req, res) => {
    // Get file and folder counts
    const fileCount = await db.query(
        'SELECT COUNT(*) FROM files WHERE user_id = $1 AND is_deleted = FALSE',
        [req.user.id]
    );

    const folderCount = await db.query(
        'SELECT COUNT(*) FROM folders WHERE user_id = $1',
        [req.user.id]
    );

    const shareCount = await db.query(
        'SELECT COUNT(*) FROM shared_links WHERE created_by = $1',
        [req.user.id]
    );

    const trashCount = await db.query(
        'SELECT COUNT(*) FROM files WHERE user_id = $1 AND is_deleted = TRUE',
        [req.user.id]
    );

    res.json({
        success: true,
        data: {
            fileCount: parseInt(fileCount.rows[0].count),
            folderCount: parseInt(folderCount.rows[0].count),
            shareCount: parseInt(shareCount.rows[0].count),
            trashCount: parseInt(trashCount.rows[0].count),
            storage: {
                used: parseInt(req.user.storage_used),
                usedFormatted: formatFileSize(parseInt(req.user.storage_used)),
                limit: parseInt(req.user.storage_limit),
                limitFormatted: formatFileSize(parseInt(req.user.storage_limit)),
                percentage: getStoragePercentage(req.user),
            },
        },
    });
});

module.exports = {
    getStorageUsage,
    getStorageBreakdown,
    getRecentFiles,
    getDashboardStats,
};
