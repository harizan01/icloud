const db = require('../config/database');
const s3 = require('../config/s3');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { generateUniqueFilename, sanitizeFilename, getMimeTypeCategory } = require('../middleware/upload');
const { parseSort, paginationResponse, hasStorageSpace } = require('../utils/helpers');

/**
 * Upload file(s)
 * POST /api/files/upload
 */
const uploadFile = asyncHandler(async (req, res) => {
    const files = req.files || (req.file ? [req.file] : []);

    if (files.length === 0) {
        throw new AppError('No files provided', 400);
    }

    const folderId = req.body.folderId || null;
    const uploadedFiles = [];
    let totalSize = 0;

    // Validate folder if provided
    if (folderId) {
        const folderResult = await db.query(
            'SELECT id FROM folders WHERE id = $1 AND user_id = $2',
            [folderId, req.user.id]
        );
        if (folderResult.rows.length === 0) {
            throw new AppError('Folder not found', 404);
        }
    }

    // Calculate total size
    for (const file of files) {
        totalSize += file.size;
    }

    // Check storage limit
    if (!hasStorageSpace(req.user, totalSize)) {
        throw new AppError('Insufficient storage space', 400);
    }

    // Upload files to S3 and create database records
    const client = await db.getClient();

    try {
        await client.query('BEGIN');

        for (const file of files) {
            const originalFilename = sanitizeFilename(file.originalname);
            const filename = generateUniqueFilename(originalFilename);
            const s3Key = s3.generateS3Key(req.user.id, filename);

            // Upload to S3
            await s3.uploadFile(s3Key, file.buffer, file.mimetype);

            // Create database record
            const result = await client.query(
                `INSERT INTO files (user_id, filename, original_filename, file_path, file_size, mime_type, folder_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, filename, original_filename, file_path, file_size, mime_type, folder_id, created_at`,
                [req.user.id, filename, originalFilename, s3Key, file.size, file.mimetype, folderId]
            );

            uploadedFiles.push({
                id: result.rows[0].id,
                filename: result.rows[0].original_filename,
                size: parseInt(result.rows[0].file_size),
                mimeType: result.rows[0].mime_type,
                folderId: result.rows[0].folder_id,
                createdAt: result.rows[0].created_at,
            });
        }

        // Update user storage
        await client.query(
            'UPDATE users SET storage_used = storage_used + $1 WHERE id = $2',
            [totalSize, req.user.id]
        );

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }

    res.status(201).json({
        success: true,
        message: `${uploadedFiles.length} file(s) uploaded successfully`,
        data: {
            files: uploadedFiles,
        },
    });
});

/**
 * List files
 * GET /api/files
 */
const listFiles = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;
    const folderId = req.query.folderId || null;
    const showDeleted = req.query.showDeleted === 'true';
    const fileType = req.query.fileType; // Filter by category
    const search = req.query.search;
    const { field: sortField, direction: sortDirection } = parseSort(req.query.sort);

    let whereClause = 'WHERE user_id = $1';
    const params = [req.user.id];
    let paramIndex = 2;

    // Filter by folder
    if (folderId === 'root') {
        whereClause += ' AND folder_id IS NULL';
    } else if (folderId) {
        whereClause += ` AND folder_id = $${paramIndex}`;
        params.push(folderId);
        paramIndex++;
    }

    // Filter by deleted status
    if (!showDeleted) {
        whereClause += ' AND is_deleted = FALSE';
    }

    // Search by filename
    if (search) {
        whereClause += ` AND original_filename ILIKE $${paramIndex}`;
        params.push(`%${search}%`);
        paramIndex++;
    }

    // Filter by file type category
    if (fileType) {
        let mimePattern;
        switch (fileType) {
            case 'images':
                mimePattern = 'image/%';
                break;
            case 'videos':
                mimePattern = 'video/%';
                break;
            case 'audio':
                mimePattern = 'audio/%';
                break;
            case 'documents':
                whereClause += ` AND (mime_type LIKE 'text/%' OR mime_type LIKE '%document%' OR mime_type LIKE '%pdf%' OR mime_type LIKE '%spreadsheet%')`;
                break;
            default:
                mimePattern = null;
        }
        if (mimePattern) {
            whereClause += ` AND mime_type LIKE $${paramIndex}`;
            params.push(mimePattern);
            paramIndex++;
        }
    }

    // Get total count
    const countResult = await db.query(
        `SELECT COUNT(*) FROM files ${whereClause}`,
        params
    );
    const total = parseInt(countResult.rows[0].count);

    // Get files
    const filesResult = await db.query(
        `SELECT id, filename, original_filename, file_size, mime_type, folder_id, is_deleted, created_at, updated_at
     FROM files ${whereClause}
     ORDER BY ${sortField} ${sortDirection}
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        [...params, limit, offset]
    );

    const files = filesResult.rows.map(file => ({
        id: file.id,
        filename: file.original_filename,
        size: parseInt(file.file_size),
        mimeType: file.mime_type,
        category: getMimeTypeCategory(file.mime_type),
        folderId: file.folder_id,
        isDeleted: file.is_deleted,
        createdAt: file.created_at,
        updatedAt: file.updated_at,
    }));

    res.json({
        success: true,
        ...paginationResponse(files, page, limit, total),
    });
});

/**
 * Get file by ID
 * GET /api/files/:id
 */
const getFile = asyncHandler(async (req, res) => {
    const result = await db.query(
        `SELECT id, filename, original_filename, file_path, file_size, mime_type, folder_id, is_deleted, created_at, updated_at
     FROM files WHERE id = $1 AND user_id = $2`,
        [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
        throw new AppError('File not found', 404);
    }

    const file = result.rows[0];

    res.json({
        success: true,
        data: {
            file: {
                id: file.id,
                filename: file.original_filename,
                size: parseInt(file.file_size),
                mimeType: file.mime_type,
                category: getMimeTypeCategory(file.mime_type),
                folderId: file.folder_id,
                isDeleted: file.is_deleted,
                createdAt: file.created_at,
                updatedAt: file.updated_at,
            },
        },
    });
});

/**
 * Download file (get presigned URL)
 * GET /api/files/:id/download
 */
const downloadFile = asyncHandler(async (req, res) => {
    const result = await db.query(
        `SELECT file_path, original_filename, is_deleted
     FROM files WHERE id = $1 AND user_id = $2`,
        [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
        throw new AppError('File not found', 404);
    }

    const file = result.rows[0];

    if (file.is_deleted) {
        throw new AppError('File is in trash', 400);
    }

    const downloadUrl = await s3.getPresignedDownloadUrl(file.file_path, file.original_filename);

    res.json({
        success: true,
        data: {
            downloadUrl,
            filename: file.original_filename,
        },
    });
});

/**
 * Delete file (soft delete)
 * DELETE /api/files/:id
 */
const deleteFile = asyncHandler(async (req, res) => {
    const result = await db.query(
        `UPDATE files 
     SET is_deleted = TRUE, deleted_at = NOW()
     WHERE id = $1 AND user_id = $2 AND is_deleted = FALSE
     RETURNING id, original_filename`,
        [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
        throw new AppError('File not found or already deleted', 404);
    }

    res.json({
        success: true,
        message: 'File moved to trash',
        data: {
            fileId: result.rows[0].id,
            filename: result.rows[0].original_filename,
        },
    });
});

/**
 * Permanently delete file
 * DELETE /api/files/:id/permanent
 */
const permanentDeleteFile = asyncHandler(async (req, res) => {
    const result = await db.query(
        `SELECT id, file_path, file_size FROM files WHERE id = $1 AND user_id = $2`,
        [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
        throw new AppError('File not found', 404);
    }

    const file = result.rows[0];

    // Delete from S3
    await s3.deleteFile(file.file_path);

    // Delete from database
    await db.query('DELETE FROM files WHERE id = $1', [file.id]);

    // Update user storage
    await db.query(
        'UPDATE users SET storage_used = storage_used - $1 WHERE id = $2',
        [file.file_size, req.user.id]
    );

    res.json({
        success: true,
        message: 'File permanently deleted',
    });
});

/**
 * Update file (rename/move)
 * PUT /api/files/:id
 */
const updateFile = asyncHandler(async (req, res) => {
    const { name, folderId } = req.body;

    // Check if file exists
    const existingFile = await db.query(
        'SELECT id, original_filename, folder_id FROM files WHERE id = $1 AND user_id = $2 AND is_deleted = FALSE',
        [req.params.id, req.user.id]
    );

    if (existingFile.rows.length === 0) {
        throw new AppError('File not found', 404);
    }

    // Validate new folder if provided
    if (folderId !== undefined && folderId !== null && folderId !== '') {
        const folderResult = await db.query(
            'SELECT id FROM folders WHERE id = $1 AND user_id = $2',
            [folderId, req.user.id]
        );
        if (folderResult.rows.length === 0) {
            throw new AppError('Destination folder not found', 404);
        }
    }

    // Build update query
    const updates = [];
    const params = [];
    let paramIndex = 1;

    if (name) {
        updates.push(`original_filename = $${paramIndex}`);
        params.push(sanitizeFilename(name));
        paramIndex++;
    }

    if (folderId !== undefined) {
        updates.push(`folder_id = $${paramIndex}`);
        params.push(folderId === '' ? null : folderId);
        paramIndex++;
    }

    if (updates.length === 0) {
        throw new AppError('No updates provided', 400);
    }

    params.push(req.params.id, req.user.id);

    const result = await db.query(
        `UPDATE files 
     SET ${updates.join(', ')}
     WHERE id = $${paramIndex} AND user_id = $${paramIndex + 1}
     RETURNING id, original_filename, folder_id, updated_at`,
        params
    );

    res.json({
        success: true,
        message: 'File updated successfully',
        data: {
            file: {
                id: result.rows[0].id,
                filename: result.rows[0].original_filename,
                folderId: result.rows[0].folder_id,
                updatedAt: result.rows[0].updated_at,
            },
        },
    });
});

/**
 * Copy file
 * POST /api/files/:id/copy
 */
const copyFile = asyncHandler(async (req, res) => {
    const { folderId } = req.body;

    // Get original file
    const originalResult = await db.query(
        `SELECT filename, original_filename, file_path, file_size, mime_type
     FROM files WHERE id = $1 AND user_id = $2 AND is_deleted = FALSE`,
        [req.params.id, req.user.id]
    );

    if (originalResult.rows.length === 0) {
        throw new AppError('File not found', 404);
    }

    const originalFile = originalResult.rows[0];

    // Check storage space
    if (!hasStorageSpace(req.user, parseInt(originalFile.file_size))) {
        throw new AppError('Insufficient storage space', 400);
    }

    // Generate new filename and S3 key
    const newFilename = generateUniqueFilename(originalFile.original_filename);
    const newS3Key = s3.generateS3Key(req.user.id, newFilename);

    // Copy file in S3
    await s3.copyFile(originalFile.file_path, newS3Key);

    // Create new database record
    const client = await db.getClient();

    try {
        await client.query('BEGIN');

        const result = await client.query(
            `INSERT INTO files (user_id, filename, original_filename, file_path, file_size, mime_type, folder_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, original_filename, file_size, folder_id, created_at`,
            [req.user.id, newFilename, `Copy of ${originalFile.original_filename}`, newS3Key, originalFile.file_size, originalFile.mime_type, folderId || null]
        );

        await client.query(
            'UPDATE users SET storage_used = storage_used + $1 WHERE id = $2',
            [originalFile.file_size, req.user.id]
        );

        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            message: 'File copied successfully',
            data: {
                file: {
                    id: result.rows[0].id,
                    filename: result.rows[0].original_filename,
                    size: parseInt(result.rows[0].file_size),
                    folderId: result.rows[0].folder_id,
                    createdAt: result.rows[0].created_at,
                },
            },
        });
    } catch (error) {
        await client.query('ROLLBACK');
        // Clean up S3 copy
        await s3.deleteFile(newS3Key);
        throw error;
    } finally {
        client.release();
    }
});

/**
 * Restore deleted file
 * POST /api/files/restore/:id
 */
const restoreFile = asyncHandler(async (req, res) => {
    const result = await db.query(
        `UPDATE files 
     SET is_deleted = FALSE, deleted_at = NULL
     WHERE id = $1 AND user_id = $2 AND is_deleted = TRUE
     RETURNING id, original_filename`,
        [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
        throw new AppError('File not found or not in trash', 404);
    }

    res.json({
        success: true,
        message: 'File restored successfully',
        data: {
            fileId: result.rows[0].id,
            filename: result.rows[0].original_filename,
        },
    });
});

/**
 * Get trash files
 * GET /api/files/trash
 */
const getTrash = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    const countResult = await db.query(
        'SELECT COUNT(*) FROM files WHERE user_id = $1 AND is_deleted = TRUE',
        [req.user.id]
    );
    const total = parseInt(countResult.rows[0].count);

    const filesResult = await db.query(
        `SELECT id, original_filename, file_size, mime_type, deleted_at
     FROM files WHERE user_id = $1 AND is_deleted = TRUE
     ORDER BY deleted_at DESC
     LIMIT $2 OFFSET $3`,
        [req.user.id, limit, offset]
    );

    const files = filesResult.rows.map(file => ({
        id: file.id,
        filename: file.original_filename,
        size: parseInt(file.file_size),
        mimeType: file.mime_type,
        category: getMimeTypeCategory(file.mime_type),
        deletedAt: file.deleted_at,
    }));

    res.json({
        success: true,
        ...paginationResponse(files, page, limit, total),
    });
});

/**
 * Empty trash
 * DELETE /api/files/trash
 */
const emptyTrash = asyncHandler(async (req, res) => {
    // Get all files in trash
    const trashFiles = await db.query(
        'SELECT id, file_path, file_size FROM files WHERE user_id = $1 AND is_deleted = TRUE',
        [req.user.id]
    );

    if (trashFiles.rows.length === 0) {
        return res.json({
            success: true,
            message: 'Trash is already empty',
        });
    }

    // Delete files from S3
    for (const file of trashFiles.rows) {
        await s3.deleteFile(file.file_path);
    }

    // Calculate total size to reclaim
    const totalSize = trashFiles.rows.reduce((sum, file) => sum + parseInt(file.file_size), 0);

    // Delete from database
    await db.query('DELETE FROM files WHERE user_id = $1 AND is_deleted = TRUE', [req.user.id]);

    // Update user storage
    await db.query(
        'UPDATE users SET storage_used = storage_used - $1 WHERE id = $2',
        [totalSize, req.user.id]
    );

    res.json({
        success: true,
        message: `${trashFiles.rows.length} file(s) permanently deleted`,
        data: {
            deletedCount: trashFiles.rows.length,
            reclaimedSpace: totalSize,
        },
    });
});

module.exports = {
    uploadFile,
    listFiles,
    getFile,
    downloadFile,
    deleteFile,
    permanentDeleteFile,
    updateFile,
    copyFile,
    restoreFile,
    getTrash,
    emptyTrash,
};
