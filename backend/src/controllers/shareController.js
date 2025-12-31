const bcrypt = require('bcrypt');
const db = require('../config/database');
const s3 = require('../config/s3');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { generateShareToken, paginationResponse } = require('../utils/helpers');

/**
 * Create shareable link for a file
 * POST /api/share/create
 */
const createShareLink = asyncHandler(async (req, res) => {
    const { fileId, expiresAt, password, maxDownloads } = req.body;

    // Verify file exists and belongs to user
    const fileResult = await db.query(
        'SELECT id, original_filename, is_deleted FROM files WHERE id = $1 AND user_id = $2',
        [fileId, req.user.id]
    );

    if (fileResult.rows.length === 0) {
        throw new AppError('File not found', 404);
    }

    if (fileResult.rows[0].is_deleted) {
        throw new AppError('Cannot share a deleted file', 400);
    }

    // Generate unique share token
    const shareToken = generateShareToken();

    // Hash password if provided
    let passwordHash = null;
    if (password) {
        passwordHash = await bcrypt.hash(password, 10);
    }

    // Create share link
    const result = await db.query(
        `INSERT INTO shared_links (file_id, share_token, expires_at, password_hash, max_downloads, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, share_token, expires_at, max_downloads, download_count, created_at`,
        [fileId, shareToken, expiresAt || null, passwordHash, maxDownloads || null, req.user.id]
    );

    const shareLink = result.rows[0];

    res.status(201).json({
        success: true,
        message: 'Share link created successfully',
        data: {
            shareLink: {
                id: shareLink.id,
                token: shareLink.share_token,
                url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/share/${shareLink.share_token}`,
                expiresAt: shareLink.expires_at,
                maxDownloads: shareLink.max_downloads,
                downloadCount: shareLink.download_count,
                hasPassword: !!password,
                createdAt: shareLink.created_at,
            },
            file: {
                id: fileResult.rows[0].id,
                filename: fileResult.rows[0].original_filename,
            },
        },
    });
});

/**
 * Access shared file (public endpoint)
 * GET /api/share/:token
 */
const accessSharedFile = asyncHandler(async (req, res) => {
    const { token } = req.params;
    const { password } = req.query;

    // Get share link with file info
    const result = await db.query(
        `SELECT sl.id, sl.file_id, sl.expires_at, sl.password_hash, sl.download_count, sl.max_downloads,
            f.original_filename, f.file_size, f.mime_type, f.file_path, f.is_deleted
     FROM shared_links sl
     JOIN files f ON sl.file_id = f.id
     WHERE sl.share_token = $1`,
        [token]
    );

    if (result.rows.length === 0) {
        throw new AppError('Share link not found', 404);
    }

    const share = result.rows[0];

    // Check if file is deleted
    if (share.is_deleted) {
        throw new AppError('This file is no longer available', 404);
    }

    // Check expiration
    if (share.expires_at && new Date(share.expires_at) < new Date()) {
        throw new AppError('Share link has expired', 410);
    }

    // Check download limit
    if (share.max_downloads && share.download_count >= share.max_downloads) {
        throw new AppError('Download limit reached', 410);
    }

    // Check password if required
    if (share.password_hash) {
        if (!password) {
            return res.json({
                success: true,
                data: {
                    requiresPassword: true,
                    file: {
                        filename: share.original_filename,
                        size: parseInt(share.file_size),
                        mimeType: share.mime_type,
                    },
                },
            });
        }

        const isValidPassword = await bcrypt.compare(password, share.password_hash);
        if (!isValidPassword) {
            throw new AppError('Invalid password', 401);
        }
    }

    // Generate presigned download URL
    const downloadUrl = await s3.getPresignedDownloadUrl(share.file_path, share.original_filename);

    // Increment download count
    await db.query(
        'UPDATE shared_links SET download_count = download_count + 1 WHERE id = $1',
        [share.id]
    );

    res.json({
        success: true,
        data: {
            file: {
                filename: share.original_filename,
                size: parseInt(share.file_size),
                mimeType: share.mime_type,
            },
            downloadUrl,
            downloadsRemaining: share.max_downloads ? share.max_downloads - share.download_count - 1 : null,
        },
    });
});

/**
 * Get file info from shared link (without downloading)
 * GET /api/share/:token/info
 */
const getSharedFileInfo = asyncHandler(async (req, res) => {
    const { token } = req.params;

    // Get share link with file info
    const result = await db.query(
        `SELECT sl.id, sl.expires_at, sl.password_hash, sl.download_count, sl.max_downloads,
            f.original_filename, f.file_size, f.mime_type, f.is_deleted
     FROM shared_links sl
     JOIN files f ON sl.file_id = f.id
     WHERE sl.share_token = $1`,
        [token]
    );

    if (result.rows.length === 0) {
        throw new AppError('Share link not found', 404);
    }

    const share = result.rows[0];

    // Check if file is deleted
    if (share.is_deleted) {
        throw new AppError('This file is no longer available', 404);
    }

    // Check expiration
    if (share.expires_at && new Date(share.expires_at) < new Date()) {
        throw new AppError('Share link has expired', 410);
    }

    // Check download limit
    if (share.max_downloads && share.download_count >= share.max_downloads) {
        throw new AppError('Download limit reached', 410);
    }

    res.json({
        success: true,
        data: {
            requiresPassword: !!share.password_hash,
            file: {
                filename: share.original_filename,
                size: parseInt(share.file_size),
                mimeType: share.mime_type,
            },
            expiresAt: share.expires_at,
            downloadsRemaining: share.max_downloads ? share.max_downloads - share.download_count : null,
        },
    });
});

/**
 * List user's shared links
 * GET /api/share/list
 */
const listShareLinks = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    const countResult = await db.query(
        'SELECT COUNT(*) FROM shared_links WHERE created_by = $1',
        [req.user.id]
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await db.query(
        `SELECT sl.id, sl.share_token, sl.expires_at, sl.download_count, sl.max_downloads, 
            sl.password_hash IS NOT NULL as has_password, sl.created_at,
            f.id as file_id, f.original_filename, f.file_size, f.is_deleted
     FROM shared_links sl
     JOIN files f ON sl.file_id = f.id
     WHERE sl.created_by = $1
     ORDER BY sl.created_at DESC
     LIMIT $2 OFFSET $3`,
        [req.user.id, limit, offset]
    );

    const shareLinks = result.rows.map(link => ({
        id: link.id,
        token: link.share_token,
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/share/${link.share_token}`,
        expiresAt: link.expires_at,
        isExpired: link.expires_at && new Date(link.expires_at) < new Date(),
        downloadCount: link.download_count,
        maxDownloads: link.max_downloads,
        hasPassword: link.has_password,
        createdAt: link.created_at,
        file: {
            id: link.file_id,
            filename: link.original_filename,
            size: parseInt(link.file_size),
            isDeleted: link.is_deleted,
        },
    }));

    res.json({
        success: true,
        ...paginationResponse(shareLinks, page, limit, total),
    });
});

/**
 * Revoke share link
 * DELETE /api/share/:id
 */
const revokeShareLink = asyncHandler(async (req, res) => {
    const result = await db.query(
        `DELETE FROM shared_links 
     WHERE id = $1 AND created_by = $2
     RETURNING id`,
        [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
        throw new AppError('Share link not found', 404);
    }

    res.json({
        success: true,
        message: 'Share link revoked',
    });
});

/**
 * Update share link settings
 * PUT /api/share/:id
 */
const updateShareLink = asyncHandler(async (req, res) => {
    const { expiresAt, password, maxDownloads } = req.body;
    const shareId = req.params.id;

    // Check if share link exists
    const existingResult = await db.query(
        'SELECT id FROM shared_links WHERE id = $1 AND created_by = $2',
        [shareId, req.user.id]
    );

    if (existingResult.rows.length === 0) {
        throw new AppError('Share link not found', 404);
    }

    const updates = [];
    const params = [];
    let paramIndex = 1;

    if (expiresAt !== undefined) {
        updates.push(`expires_at = $${paramIndex}`);
        params.push(expiresAt || null);
        paramIndex++;
    }

    if (password !== undefined) {
        if (password) {
            const passwordHash = await bcrypt.hash(password, 10);
            updates.push(`password_hash = $${paramIndex}`);
            params.push(passwordHash);
        } else {
            updates.push(`password_hash = NULL`);
        }
        paramIndex++;
    }

    if (maxDownloads !== undefined) {
        updates.push(`max_downloads = $${paramIndex}`);
        params.push(maxDownloads || null);
        paramIndex++;
    }

    if (updates.length === 0) {
        throw new AppError('No updates provided', 400);
    }

    params.push(shareId);

    const result = await db.query(
        `UPDATE shared_links 
     SET ${updates.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING id, share_token, expires_at, max_downloads, download_count, password_hash IS NOT NULL as has_password`,
        params
    );

    res.json({
        success: true,
        message: 'Share link updated',
        data: {
            shareLink: {
                id: result.rows[0].id,
                token: result.rows[0].share_token,
                expiresAt: result.rows[0].expires_at,
                maxDownloads: result.rows[0].max_downloads,
                downloadCount: result.rows[0].download_count,
                hasPassword: result.rows[0].has_password,
            },
        },
    });
});

module.exports = {
    createShareLink,
    accessSharedFile,
    getSharedFileInfo,
    listShareLinks,
    revokeShareLink,
    updateShareLink,
};
