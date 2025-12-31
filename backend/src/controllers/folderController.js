const db = require('../config/database');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { buildFolderPath, paginationResponse } = require('../utils/helpers');

/**
 * Create folder
 * POST /api/folders
 */
const createFolder = asyncHandler(async (req, res) => {
    const { name, parentFolderId } = req.body;

    // Validate parent folder if provided
    if (parentFolderId) {
        const parentResult = await db.query(
            'SELECT id, path FROM folders WHERE id = $1 AND user_id = $2',
            [parentFolderId, req.user.id]
        );
        if (parentResult.rows.length === 0) {
            throw new AppError('Parent folder not found', 404);
        }
    }

    // Check for duplicate folder name in same parent
    const existingFolder = await db.query(
        `SELECT id FROM folders 
     WHERE user_id = $1 AND name = $2 AND 
     ${parentFolderId ? 'parent_folder_id = $3' : 'parent_folder_id IS NULL'}`,
        parentFolderId ? [req.user.id, name, parentFolderId] : [req.user.id, name]
    );

    if (existingFolder.rows.length > 0) {
        throw new AppError('Folder with this name already exists', 409);
    }

    // Build folder path
    const path = await buildFolderPath(db, parentFolderId, name);

    // Create folder
    const result = await db.query(
        `INSERT INTO folders (user_id, name, parent_folder_id, path)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, parent_folder_id, path, created_at`,
        [req.user.id, name, parentFolderId || null, path]
    );

    res.status(201).json({
        success: true,
        message: 'Folder created successfully',
        data: {
            folder: {
                id: result.rows[0].id,
                name: result.rows[0].name,
                parentFolderId: result.rows[0].parent_folder_id,
                path: result.rows[0].path,
                createdAt: result.rows[0].created_at,
            },
        },
    });
});

/**
 * List folders
 * GET /api/folders
 */
const listFolders = asyncHandler(async (req, res) => {
    const parentFolderId = req.query.parentFolderId || null;

    let whereClause = 'WHERE user_id = $1';
    const params = [req.user.id];

    if (parentFolderId === 'root') {
        whereClause += ' AND parent_folder_id IS NULL';
    } else if (parentFolderId) {
        whereClause += ' AND parent_folder_id = $2';
        params.push(parentFolderId);
    }

    const result = await db.query(
        `SELECT f.id, f.name, f.parent_folder_id, f.path, f.created_at, f.updated_at,
     (SELECT COUNT(*) FROM folders WHERE parent_folder_id = f.id) as subfolder_count,
     (SELECT COUNT(*) FROM files WHERE folder_id = f.id AND is_deleted = FALSE) as file_count
     FROM folders f ${whereClause}
     ORDER BY f.name ASC`,
        params
    );

    res.json({
        success: true,
        data: {
            folders: result.rows.map(folder => ({
                id: folder.id,
                name: folder.name,
                parentFolderId: folder.parent_folder_id,
                path: folder.path,
                subfolderCount: parseInt(folder.subfolder_count),
                fileCount: parseInt(folder.file_count),
                createdAt: folder.created_at,
                updatedAt: folder.updated_at,
            })),
        },
    });
});

/**
 * Get folder contents (files and subfolders)
 * GET /api/folders/:id
 */
const getFolderContents = asyncHandler(async (req, res) => {
    const folderId = req.params.id;

    // Get folder info
    const folderResult = await db.query(
        'SELECT id, name, parent_folder_id, path, created_at FROM folders WHERE id = $1 AND user_id = $2',
        [folderId, req.user.id]
    );

    if (folderResult.rows.length === 0) {
        throw new AppError('Folder not found', 404);
    }

    const folder = folderResult.rows[0];

    // Get subfolders
    const subfoldersResult = await db.query(
        `SELECT id, name, path, created_at,
     (SELECT COUNT(*) FROM folders WHERE parent_folder_id = f.id) as subfolder_count,
     (SELECT COUNT(*) FROM files WHERE folder_id = f.id AND is_deleted = FALSE) as file_count
     FROM folders f WHERE parent_folder_id = $1 AND user_id = $2
     ORDER BY name ASC`,
        [folderId, req.user.id]
    );

    // Get files in folder
    const filesResult = await db.query(
        `SELECT id, original_filename, file_size, mime_type, created_at, updated_at
     FROM files WHERE folder_id = $1 AND user_id = $2 AND is_deleted = FALSE
     ORDER BY original_filename ASC`,
        [folderId, req.user.id]
    );

    // Build breadcrumb
    const breadcrumb = await buildBreadcrumb(folder, req.user.id);

    res.json({
        success: true,
        data: {
            folder: {
                id: folder.id,
                name: folder.name,
                parentFolderId: folder.parent_folder_id,
                path: folder.path,
                createdAt: folder.created_at,
            },
            breadcrumb,
            subfolders: subfoldersResult.rows.map(f => ({
                id: f.id,
                name: f.name,
                path: f.path,
                subfolderCount: parseInt(f.subfolder_count),
                fileCount: parseInt(f.file_count),
                createdAt: f.created_at,
            })),
            files: filesResult.rows.map(f => ({
                id: f.id,
                filename: f.original_filename,
                size: parseInt(f.file_size),
                mimeType: f.mime_type,
                createdAt: f.created_at,
                updatedAt: f.updated_at,
            })),
        },
    });
});

/**
 * Build breadcrumb path for a folder
 */
const buildBreadcrumb = async (folder, userId) => {
    const breadcrumb = [{ id: folder.id, name: folder.name }];
    let currentParentId = folder.parent_folder_id;

    while (currentParentId) {
        const parentResult = await db.query(
            'SELECT id, name, parent_folder_id FROM folders WHERE id = $1 AND user_id = $2',
            [currentParentId, userId]
        );

        if (parentResult.rows.length === 0) break;

        breadcrumb.unshift({
            id: parentResult.rows[0].id,
            name: parentResult.rows[0].name,
        });

        currentParentId = parentResult.rows[0].parent_folder_id;
    }

    return breadcrumb;
};

/**
 * Update folder (rename/move)
 * PUT /api/folders/:id
 */
const updateFolder = asyncHandler(async (req, res) => {
    const { name, parentFolderId } = req.body;
    const folderId = req.params.id;

    // Check if folder exists
    const existingFolder = await db.query(
        'SELECT id, name, parent_folder_id, path FROM folders WHERE id = $1 AND user_id = $2',
        [folderId, req.user.id]
    );

    if (existingFolder.rows.length === 0) {
        throw new AppError('Folder not found', 404);
    }

    // Prevent moving folder into itself or its descendants
    if (parentFolderId) {
        if (parentFolderId === folderId) {
            throw new AppError('Cannot move folder into itself', 400);
        }

        // Check if new parent is a descendant
        const isDescendant = await checkIfDescendant(folderId, parentFolderId, req.user.id);
        if (isDescendant) {
            throw new AppError('Cannot move folder into its own subfolder', 400);
        }

        // Verify new parent exists
        const parentResult = await db.query(
            'SELECT id FROM folders WHERE id = $1 AND user_id = $2',
            [parentFolderId, req.user.id]
        );
        if (parentResult.rows.length === 0) {
            throw new AppError('Destination folder not found', 404);
        }
    }

    // Build update query
    const updates = [];
    const params = [];
    let paramIndex = 1;

    const newName = name || existingFolder.rows[0].name;
    const newParentId = parentFolderId !== undefined ? (parentFolderId === '' ? null : parentFolderId) : existingFolder.rows[0].parent_folder_id;

    if (name) {
        updates.push(`name = $${paramIndex}`);
        params.push(name);
        paramIndex++;
    }

    if (parentFolderId !== undefined) {
        updates.push(`parent_folder_id = $${paramIndex}`);
        params.push(parentFolderId === '' ? null : parentFolderId);
        paramIndex++;
    }

    // Update path
    const newPath = await buildFolderPath(db, newParentId, newName);
    updates.push(`path = $${paramIndex}`);
    params.push(newPath);
    paramIndex++;

    if (updates.length === 0) {
        throw new AppError('No updates provided', 400);
    }

    params.push(folderId, req.user.id);

    const result = await db.query(
        `UPDATE folders 
     SET ${updates.join(', ')}
     WHERE id = $${paramIndex} AND user_id = $${paramIndex + 1}
     RETURNING id, name, parent_folder_id, path, updated_at`,
        params
    );

    // Update paths of all descendant folders
    await updateDescendantPaths(folderId, newPath, req.user.id);

    res.json({
        success: true,
        message: 'Folder updated successfully',
        data: {
            folder: {
                id: result.rows[0].id,
                name: result.rows[0].name,
                parentFolderId: result.rows[0].parent_folder_id,
                path: result.rows[0].path,
                updatedAt: result.rows[0].updated_at,
            },
        },
    });
});

/**
 * Check if targetId is a descendant of folderId
 */
const checkIfDescendant = async (folderId, targetId, userId) => {
    const result = await db.query(
        `WITH RECURSIVE descendants AS (
      SELECT id FROM folders WHERE parent_folder_id = $1 AND user_id = $3
      UNION ALL
      SELECT f.id FROM folders f INNER JOIN descendants d ON f.parent_folder_id = d.id
    )
    SELECT id FROM descendants WHERE id = $2`,
        [folderId, targetId, userId]
    );

    return result.rows.length > 0;
};

/**
 * Update paths of all descendant folders
 */
const updateDescendantPaths = async (parentFolderId, parentPath, userId) => {
    const children = await db.query(
        'SELECT id, name FROM folders WHERE parent_folder_id = $1 AND user_id = $2',
        [parentFolderId, userId]
    );

    for (const child of children.rows) {
        const newPath = `${parentPath}/${child.name}`;
        await db.query(
            'UPDATE folders SET path = $1 WHERE id = $2',
            [newPath, child.id]
        );
        await updateDescendantPaths(child.id, newPath, userId);
    }
};

/**
 * Delete folder and contents
 * DELETE /api/folders/:id
 */
const deleteFolder = asyncHandler(async (req, res) => {
    const folderId = req.params.id;

    // Check if folder exists
    const folderResult = await db.query(
        'SELECT id, name FROM folders WHERE id = $1 AND user_id = $2',
        [folderId, req.user.id]
    );

    if (folderResult.rows.length === 0) {
        throw new AppError('Folder not found', 404);
    }

    // Soft delete all files in folder and subfolders
    await db.query(
        `WITH RECURSIVE folder_tree AS (
      SELECT id FROM folders WHERE id = $1
      UNION ALL
      SELECT f.id FROM folders f INNER JOIN folder_tree ft ON f.parent_folder_id = ft.id
    )
    UPDATE files SET is_deleted = TRUE, deleted_at = NOW()
    WHERE folder_id IN (SELECT id FROM folder_tree) AND user_id = $2`,
        [folderId, req.user.id]
    );

    // Delete folder and all subfolders (CASCADE will handle subfolders)
    await db.query('DELETE FROM folders WHERE id = $1 AND user_id = $2', [folderId, req.user.id]);

    res.json({
        success: true,
        message: 'Folder and contents deleted',
    });
});

/**
 * Get folder tree (hierarchical structure)
 * GET /api/folders/tree
 */
const getFolderTree = asyncHandler(async (req, res) => {
    const result = await db.query(
        `WITH RECURSIVE folder_tree AS (
      SELECT id, name, parent_folder_id, path, 0 as depth
      FROM folders WHERE user_id = $1 AND parent_folder_id IS NULL
      UNION ALL
      SELECT f.id, f.name, f.parent_folder_id, f.path, ft.depth + 1
      FROM folders f INNER JOIN folder_tree ft ON f.parent_folder_id = ft.id
    )
    SELECT * FROM folder_tree ORDER BY path`,
        [req.user.id]
    );

    // Build tree structure
    const tree = buildTree(result.rows);

    res.json({
        success: true,
        data: {
            tree,
        },
    });
});

/**
 * Build hierarchical tree from flat list
 */
const buildTree = (folders) => {
    const folderMap = new Map();
    const roots = [];

    // First pass: create map
    folders.forEach(folder => {
        folderMap.set(folder.id, {
            id: folder.id,
            name: folder.name,
            path: folder.path,
            children: [],
        });
    });

    // Second pass: build tree
    folders.forEach(folder => {
        const node = folderMap.get(folder.id);
        if (folder.parent_folder_id) {
            const parent = folderMap.get(folder.parent_folder_id);
            if (parent) {
                parent.children.push(node);
            }
        } else {
            roots.push(node);
        }
    });

    return roots;
};

module.exports = {
    createFolder,
    listFolders,
    getFolderContents,
    updateFolder,
    deleteFolder,
    getFolderTree,
};
