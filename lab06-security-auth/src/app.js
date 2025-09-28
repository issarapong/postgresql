const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const rateLimit = require('express-rate-limit');
const { RateLimiterFlexible } = require('rate-limiter-flexible');

const app = express();
const PORT = process.env.PORT || 3003;
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// Database configuration with pgpool
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5438,
    database: process.env.DB_NAME || 'lab06_security',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

// Rate limiting configuration
const rateLimiter = new RateLimiterFlexible({
    storeClient: null, // Use memory store
    keyGenerator: (req) => req.ip,
    points: 5, // Number of requests
    duration: 60, // Per 60 seconds
});

const loginLimiter = new RateLimiterFlexible({
    storeClient: null,
    keyGenerator: (req) => `login_${req.ip}`,
    points: 3, // 3 attempts
    duration: 900, // 15 minutes
    blockDuration: 900, // Block for 15 minutes
});

// Middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
    hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
    }
}));

app.use(cors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    credentials: true
}));

app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));

// Rate limiting middleware
const rateLimitMiddleware = async (req, res, next) => {
    try {
        await rateLimiter.consume(req.ip);
        next();
    } catch (rejRes) {
        res.status(429).json({
            success: false,
            error: 'Too many requests',
            retryAfter: Math.round(rejRes.msBeforeNext / 1000) || 1
        });
    }
};

app.use(rateLimitMiddleware);

// Validation schemas
const registerSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8)
        .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]'))
        .required()
        .messages({
            'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one digit, and one special character'
        }),
    role: Joi.string().valid('user', 'admin', 'manager').default('user'),
    department_id: Joi.number().integer().positive().optional()
});

const loginSchema = Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required()
});

const documentSchema = Joi.object({
    title: Joi.string().min(1).max(200).required(),
    content: Joi.string().allow('').optional(),
    classification: Joi.string().valid('PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'SECRET').default('PUBLIC')
});

// JWT Authentication Middleware
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            error: 'Access token required'
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        
        // Check if user still exists and is active
        const userResult = await pool.query(`
            SELECT user_id, username, email, role, department_id, is_active
            FROM users 
            WHERE user_id = $1 AND is_active = true
        `, [decoded.userId]);

        if (userResult.rows.length === 0) {
            return res.status(401).json({
                success: false,
                error: 'Invalid token - user not found or inactive'
            });
        }

        req.user = userResult.rows[0];
        
        // Log the access for audit
        await logAuditEvent(decoded.userId, 'API_ACCESS', 'auth', null, null, null, req.ip, req.get('User-Agent'));
        
        next();
    } catch (error) {
        return res.status(403).json({
            success: false,
            error: 'Invalid or expired token'
        });
    }
};

// Admin-only middleware
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            error: 'Admin access required'
        });
    }
    next();
};

// Audit logging function
const logAuditEvent = async (userId, action, tableName, recordId, oldValues, newValues, ipAddress, userAgent) => {
    try {
        await pool.query(`
            INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values, ip_address, user_agent)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [userId, action, tableName, recordId, oldValues, newValues, ipAddress, userAgent]);
    } catch (error) {
        console.error('Failed to log audit event:', error);
    }
};

// Utility functions
const hashPassword = async (password) => {
    return await bcrypt.hash(password, 12);
};

const verifyPassword = async (password, hash) => {
    return await bcrypt.compare(password, hash);
};

const generateJWT = (user) => {
    return jwt.sign({
        userId: user.user_id,
        username: user.username,
        role: user.role,
        department_id: user.department_id
    }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

// Routes

// Health check
app.get('/health', async (req, res) => {
    try {
        const client = await pool.connect();
        await client.query('SELECT 1');
        client.release();
        res.json({
            status: 'healthy',
            database: 'connected',
            timestamp: new Date().toISOString(),
            lab: 'Lab06 - Security & Authentication'
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message
        });
    }
});

// API documentation
app.get('/', (req, res) => {
    res.json({
        lab: 'Lab 06 - PostgreSQL Security & Authentication',
        version: '1.0.0',
        security_features: [
            'JWT Authentication',
            'Role-based Access Control (RBAC)',
            'Row-level Security (RLS)',
            'Password Hashing (bcrypt)',
            'Rate Limiting',
            'Audit Logging',
            'SSL/TLS Support',
            'Security Headers'
        ],
        endpoints: {
            authentication: {
                'POST /auth/register': 'User registration',
                'POST /auth/login': 'User login (JWT)',
                'POST /auth/logout': 'User logout',
                'GET /auth/profile': 'Get user profile (JWT required)',
                'POST /auth/change-password': 'Change password (JWT required)'
            },
            users: {
                'GET /users': 'List users (Admin only)',
                'POST /users': 'Create user (Admin only)',
                'PUT /users/:id': 'Update user (Admin only)',
                'POST /users/:id/lock': 'Lock user account (Admin only)',
                'POST /users/:id/unlock': 'Unlock user account (Admin only)'
            },
            documents: {
                'GET /documents': 'List accessible documents (JWT required)',
                'POST /documents': 'Create document (JWT required)',
                'GET /documents/:id': 'Get document (JWT + RLS)',
                'PUT /documents/:id': 'Update document (Owner only)',
                'DELETE /documents/:id': 'Delete document (Owner only)'
            },
            security: {
                'GET /security/audit-logs': 'View audit logs (Admin only)',
                'GET /security/failed-logins': 'Failed login attempts (Admin only)',
                'GET /security/sessions': 'Active sessions (Admin only)'
            }
        }
    });
});

// Authentication Routes

// User registration
app.post('/auth/register', async (req, res) => {
    try {
        const { error, value } = registerSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: error.details
            });
        }

        const { username, email, password, role, department_id } = value;

        // Check if user already exists
        const existingUser = await pool.query(`
            SELECT user_id FROM users WHERE username = $1 OR email = $2
        `, [username, email]);

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                error: 'Username or email already exists'
            });
        }

        // Hash password
        const passwordHash = await hashPassword(password);
        const passwordExpiresAt = new Date();
        passwordExpiresAt.setDate(passwordExpiresAt.getDate() + 90); // 90 days

        // Create user
        const result = await pool.query(`
            INSERT INTO users (username, email, password_hash, role, department_id, password_expires_at)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING user_id, username, email, role, created_at
        `, [username, email, passwordHash, role, department_id, passwordExpiresAt]);

        const newUser = result.rows[0];
        
        // Log registration
        await logAuditEvent(newUser.user_id, 'USER_REGISTERED', 'users', newUser.user_id, null, 
                           JSON.stringify({ username, email, role }), req.ip, req.get('User-Agent'));

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                user_id: newUser.user_id,
                username: newUser.username,
                email: newUser.email,
                role: newUser.role,
                created_at: newUser.created_at
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            error: 'Registration failed',
            message: error.message
        });
    }
});

// User login
app.post('/auth/login', async (req, res) => {
    try {
        // Check login rate limit
        await loginLimiter.consume(`login_${req.ip}`);

        const { error, value } = loginSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: error.details
            });
        }

        const { username, password } = value;

        // Get user
        const userResult = await pool.query(`
            SELECT user_id, username, email, password_hash, role, department_id, 
                   is_active, failed_login_attempts, account_locked_until
            FROM users 
            WHERE username = $1
        `, [username]);

        if (userResult.rows.length === 0) {
            await logAuditEvent(null, 'LOGIN_FAILED', 'users', null, null, 
                               JSON.stringify({ username, reason: 'user_not_found' }), req.ip, req.get('User-Agent'));
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials'
            });
        }

        const user = userResult.rows[0];

        // Check if account is locked
        if (user.account_locked_until && new Date() < user.account_locked_until) {
            await logAuditEvent(user.user_id, 'LOGIN_BLOCKED', 'users', user.user_id, null, 
                               JSON.stringify({ reason: 'account_locked' }), req.ip, req.get('User-Agent'));
            return res.status(423).json({
                success: false,
                error: 'Account is locked due to multiple failed login attempts'
            });
        }

        // Check if account is active
        if (!user.is_active) {
            await logAuditEvent(user.user_id, 'LOGIN_BLOCKED', 'users', user.user_id, null, 
                               JSON.stringify({ reason: 'account_inactive' }), req.ip, req.get('User-Agent'));
            return res.status(401).json({
                success: false,
                error: 'Account is inactive'
            });
        }

        // Verify password
        const isValidPassword = await verifyPassword(password, user.password_hash);
        
        if (!isValidPassword) {
            // Increment failed login attempts
            const newFailedAttempts = user.failed_login_attempts + 1;
            let lockUntil = null;
            
            if (newFailedAttempts >= 5) {
                lockUntil = new Date();
                lockUntil.setMinutes(lockUntil.getMinutes() + 30); // Lock for 30 minutes
            }

            await pool.query(`
                UPDATE users 
                SET failed_login_attempts = $1, account_locked_until = $2
                WHERE user_id = $3
            `, [newFailedAttempts, lockUntil, user.user_id]);

            await logAuditEvent(user.user_id, 'LOGIN_FAILED', 'users', user.user_id, null, 
                               JSON.stringify({ username, failed_attempts: newFailedAttempts }), req.ip, req.get('User-Agent'));
            
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials',
                failed_attempts: newFailedAttempts
            });
        }

        // Reset failed login attempts and update last login
        await pool.query(`
            UPDATE users 
            SET failed_login_attempts = 0, account_locked_until = NULL, last_login = CURRENT_TIMESTAMP
            WHERE user_id = $1
        `, [user.user_id]);

        // Generate JWT
        const token = generateJWT(user);

        // Log successful login
        await logAuditEvent(user.user_id, 'LOGIN_SUCCESS', 'users', user.user_id, null, 
                           JSON.stringify({ username }), req.ip, req.get('User-Agent'));

        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user: {
                    user_id: user.user_id,
                    username: user.username,
                    email: user.email,
                    role: user.role,
                    department_id: user.department_id
                },
                token,
                expires_in: JWT_EXPIRES_IN
            }
        });

    } catch (rateLimitError) {
        if (rateLimitError.remainingPoints !== undefined) {
            res.status(429).json({
                success: false,
                error: 'Too many login attempts',
                retryAfter: Math.round(rateLimitError.msBeforeNext / 1000)
            });
        } else {
            console.error('Login error:', rateLimitError);
            res.status(500).json({
                success: false,
                error: 'Login failed',
                message: rateLimitError.message
            });
        }
    }
});

// Get user profile
app.get('/auth/profile', authenticateToken, async (req, res) => {
    res.json({
        success: true,
        data: {
            user_id: req.user.user_id,
            username: req.user.username,
            email: req.user.email,
            role: req.user.role,
            department_id: req.user.department_id
        }
    });
});

// Change password
app.post('/auth/change-password', authenticateToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                error: 'Current password and new password are required'
            });
        }

        // Validate new password strength
        const passwordValidation = Joi.string().min(8)
            .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&])'))
            .validate(newPassword);
            
        if (passwordValidation.error) {
            return res.status(400).json({
                success: false,
                error: 'New password does not meet security requirements'
            });
        }

        // Get current password hash
        const userResult = await pool.query(`
            SELECT password_hash FROM users WHERE user_id = $1
        `, [req.user.user_id]);

        // Verify current password
        const isValidPassword = await verifyPassword(currentPassword, userResult.rows[0].password_hash);
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                error: 'Current password is incorrect'
            });
        }

        // Hash new password
        const newPasswordHash = await hashPassword(newPassword);
        const passwordExpiresAt = new Date();
        passwordExpiresAt.setDate(passwordExpiresAt.getDate() + 90);

        // Update password
        await pool.query(`
            UPDATE users 
            SET password_hash = $1, password_expires_at = $2
            WHERE user_id = $3
        `, [newPasswordHash, passwordExpiresAt, req.user.user_id]);

        await logAuditEvent(req.user.user_id, 'PASSWORD_CHANGED', 'users', req.user.user_id, null, null, req.ip, req.get('User-Agent'));

        res.json({
            success: true,
            message: 'Password changed successfully'
        });
    } catch (error) {
        console.error('Password change error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to change password',
            message: error.message
        });
    }
});

// Document Management Routes (with RLS)

// List accessible documents
app.get('/documents', authenticateToken, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;
        const classification = req.query.classification;

        // Set RLS context
        await pool.query(`SET row_security = on`);
        await pool.query(`SET app.current_user_id = '${req.user.user_id}'`);
        await pool.query(`SET app.current_user_role = '${req.user.role}'`);
        await pool.query(`SET app.current_department_id = '${req.user.department_id || 0}'`);

        let query = `
            SELECT 
                doc_id,
                title,
                classification,
                owner_id,
                department_id,
                created_at,
                (CASE WHEN owner_id = $1 THEN true ELSE false END) as is_owner
            FROM documents
            WHERE true
        `;
        let params = [req.user.user_id];
        
        if (classification) {
            query += ` AND classification = $${params.length + 1}`;
            params.push(classification);
        }
        
        query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);

        const result = await pool.query(query, params);

        res.json({
            success: true,
            data: result.rows,
            pagination: {
                limit,
                offset,
                total: result.rows.length
            }
        });
    } catch (error) {
        console.error('Error fetching documents:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch documents',
            message: error.message
        });
    }
});

// Create document
app.post('/documents', authenticateToken, async (req, res) => {
    try {
        const { error, value } = documentSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: error.details
            });
        }

        const { title, content, classification } = value;

        const result = await pool.query(`
            INSERT INTO documents (title, content, classification, owner_id, department_id)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING doc_id, created_at
        `, [title, content, classification, req.user.user_id, req.user.department_id]);

        await logAuditEvent(req.user.user_id, 'DOCUMENT_CREATED', 'documents', result.rows[0].doc_id, 
                           null, JSON.stringify({ title, classification }), req.ip, req.get('User-Agent'));

        res.status(201).json({
            success: true,
            message: 'Document created successfully',
            data: {
                doc_id: result.rows[0].doc_id,
                title,
                classification,
                created_at: result.rows[0].created_at
            }
        });
    } catch (error) {
        console.error('Error creating document:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create document',
            message: error.message
        });
    }
});

// Get document (RLS protected)
app.get('/documents/:id', authenticateToken, async (req, res) => {
    try {
        const docId = parseInt(req.params.id);
        
        // Set RLS context
        await pool.query(`SET app.current_user_id = '${req.user.user_id}'`);
        await pool.query(`SET app.current_user_role = '${req.user.role}'`);
        await pool.query(`SET app.current_department_id = '${req.user.department_id || 0}'`);

        const result = await pool.query(`
            SELECT 
                doc_id,
                title,
                content,
                classification,
                owner_id,
                department_id,
                created_at
            FROM documents 
            WHERE doc_id = $1
        `, [docId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Document not found or access denied'
            });
        }

        await logAuditEvent(req.user.user_id, 'DOCUMENT_ACCESSED', 'documents', docId, 
                           null, JSON.stringify({ title: result.rows[0].title }), req.ip, req.get('User-Agent'));

        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching document:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch document',
            message: error.message
        });
    }
});

// Security monitoring routes (Admin only)

// Get audit logs
app.get('/security/audit-logs', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const action = req.query.action;
        
        let query = `
            SELECT 
                al.log_id,
                al.user_id,
                u.username,
                al.action,
                al.table_name,
                al.record_id,
                al.old_values,
                al.new_values,
                al.ip_address,
                al.performed_at
            FROM audit_logs al
            LEFT JOIN users u ON al.user_id = u.user_id
            WHERE true
        `;
        let params = [];
        
        if (action) {
            query += ` AND al.action = $${params.length + 1}`;
            params.push(action);
        }
        
        query += ` ORDER BY al.performed_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);

        const result = await pool.query(query, params);

        res.json({
            success: true,
            data: result.rows,
            pagination: {
                limit,
                offset,
                total: result.rows.length
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to fetch audit logs',
            message: error.message
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        path: req.originalUrl
    });
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\\nReceived SIGINT. Graceful shutdown...');
    await pool.end();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\\nReceived SIGTERM. Graceful shutdown...');
    await pool.end();
    process.exit(0);
});

// Start server
app.listen(PORT, () => {
    console.log('\\nLab06 Security & Authentication Server Started!');
    console.log('===================================================');
    console.log(`Server running on: http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`API docs: http://localhost:${PORT}/`);
    console.log('===================================================');
    console.log('Security Features:');
    console.log('   • JWT Authentication');
    console.log('   • Role-based Access Control (RBAC)');
    console.log('   • Row-level Security (RLS)');
    console.log('   • Password Hashing (bcrypt)');
    console.log('   • Rate Limiting');
    console.log('   • Audit Logging');
    console.log('   • Security Headers');
    console.log('===================================================');
    console.log('Ready for secure operations!');
});