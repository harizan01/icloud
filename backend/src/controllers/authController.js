const bcrypt = require('bcrypt');
const db = require('../config/database');
const {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken
} = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

/**
 * Register a new user
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
    const { email, password, name } = req.body;

    // Check if user already exists
    const existingUser = await db.query(
        'SELECT id FROM users WHERE email = $1',
        [email]
    );

    if (existingUser.rows.length > 0) {
        throw new AppError('Email already registered', 409);
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const result = await db.query(
        `INSERT INTO users (email, password_hash, name) 
     VALUES ($1, $2, $3) 
     RETURNING id, email, name, storage_used, storage_limit, created_at`,
        [email, passwordHash, name || null]
    );

    const user = result.rows[0];

    // Generate tokens
    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token hash
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await db.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) 
     VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
        [user.id, refreshTokenHash]
    );

    res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                storageUsed: parseInt(user.storage_used),
                storageLimit: parseInt(user.storage_limit),
                createdAt: user.created_at,
            },
            accessToken,
            refreshToken,
        },
    });
});

/**
 * Login user
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // Find user
    const result = await db.query(
        `SELECT id, email, password_hash, name, storage_used, storage_limit, created_at 
     FROM users WHERE email = $1`,
        [email]
    );

    if (result.rows.length === 0) {
        throw new AppError('Invalid email or password', 401);
    }

    const user = result.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
        throw new AppError('Invalid email or password', 401);
    }

    // Generate tokens
    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token hash
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await db.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) 
     VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
        [user.id, refreshTokenHash]
    );

    res.json({
        success: true,
        message: 'Login successful',
        data: {
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                storageUsed: parseInt(user.storage_used),
                storageLimit: parseInt(user.storage_limit),
                createdAt: user.created_at,
            },
            accessToken,
            refreshToken,
        },
    });
});

/**
 * Logout user
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    if (refreshToken) {
        // Invalidate the specific refresh token
        const tokens = await db.query(
            'SELECT id, token_hash FROM refresh_tokens WHERE user_id = $1',
            [req.user.id]
        );

        for (const token of tokens.rows) {
            const isMatch = await bcrypt.compare(refreshToken, token.token_hash);
            if (isMatch) {
                await db.query('DELETE FROM refresh_tokens WHERE id = $1', [token.id]);
                break;
            }
        }
    }

    res.json({
        success: true,
        message: 'Logged out successfully',
    });
});

/**
 * Get current user info
 * GET /api/auth/me
 */
const me = asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            user: {
                id: req.user.id,
                email: req.user.email,
                name: req.user.name,
                storageUsed: parseInt(req.user.storage_used),
                storageLimit: parseInt(req.user.storage_limit),
                createdAt: req.user.created_at,
            },
        },
    });
});

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
const refresh = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        throw new AppError('Refresh token is required', 400);
    }

    // Verify refresh token
    let decoded;
    try {
        decoded = verifyRefreshToken(refreshToken);
    } catch (error) {
        throw new AppError('Invalid or expired refresh token', 401);
    }

    // Check if refresh token exists in database
    const tokens = await db.query(
        `SELECT id, token_hash FROM refresh_tokens 
     WHERE user_id = $1 AND expires_at > NOW()`,
        [decoded.userId]
    );

    let validToken = null;
    for (const token of tokens.rows) {
        const isMatch = await bcrypt.compare(refreshToken, token.token_hash);
        if (isMatch) {
            validToken = token;
            break;
        }
    }

    if (!validToken) {
        throw new AppError('Invalid or expired refresh token', 401);
    }

    // Get user
    const userResult = await db.query(
        'SELECT id, email, name, storage_used, storage_limit FROM users WHERE id = $1',
        [decoded.userId]
    );

    if (userResult.rows.length === 0) {
        throw new AppError('User not found', 404);
    }

    // Generate new access token
    const accessToken = generateAccessToken(decoded.userId);

    res.json({
        success: true,
        data: {
            accessToken,
        },
    });
});

/**
 * Change password
 * POST /api/auth/change-password
 */
const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const result = await db.query(
        'SELECT password_hash FROM users WHERE id = $1',
        [req.user.id]
    );

    const user = result.rows[0];

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValidPassword) {
        throw new AppError('Current password is incorrect', 401);
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    // Update password
    await db.query(
        'UPDATE users SET password_hash = $1 WHERE id = $2',
        [newPasswordHash, req.user.id]
    );

    // Invalidate all refresh tokens
    await db.query('DELETE FROM refresh_tokens WHERE user_id = $1', [req.user.id]);

    res.json({
        success: true,
        message: 'Password changed successfully. Please log in again.',
    });
});

module.exports = {
    register,
    login,
    logout,
    me,
    refresh,
    changePassword,
};
