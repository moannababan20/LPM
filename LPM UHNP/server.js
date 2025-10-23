const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.tailwindcss.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com", "https://cdnjs.cloudflare.com", "https://cdn.jsdelivr.net"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"]
        }
    }
}));

// Rate limiting
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 requests per windowMs
    message: {
        error: 'Too many login attempts, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false
});

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
        error: 'Too many API requests, please try again later'
    }
});

// Middleware
app.use(cors({
    origin: ['http://localhost:3000', 'https://yourdomain.com'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use(express.static('public'));

// Database connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lpm_uhnp',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    acquireTimeout: 60000,
    timeout: 60000
});

// Test database connection
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('Database connected successfully');
        connection.release();
    } catch (error) {
        console.error('Database connection failed:', error);
        process.exit(1);
    }
}

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// File upload configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'uploads/';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB
    },
    fileFilter: function (req, file, cb) {
        const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('File type not allowed'));
        }
    }
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Authorization middleware
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        next();
    };
};

// Audit logging
async function logAudit(userId, action, entityType, entityId, oldValues = null, newValues = null, ipAddress = null) {
    try {
        await pool.execute(
            'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [userId, action, entityType, entityId, JSON.stringify(oldValues), JSON.stringify(newValues), ipAddress]
        );
    } catch (error) {
        console.error('Audit logging error:', error);
    }
}

// API Routes

// Authentication routes
app.post('/api/auth/login', loginLimiter, async (req, res) => {
    try {
        const { username, password, role } = req.body;
        
        if (!username || !password || !role) {
            return res.status(400).json({ error: 'Username, password, and role are required' });
        }
        
        // Get user from database
        const [rows] = await pool.execute(
            'SELECT id, username, email, password_hash, role, is_active, failed_login_attempts FROM users WHERE username = ? OR email = ?',
            [username, username]
        );
        
        if (rows.length === 0) {
            await logAudit(null, 'LOGIN_FAILED', 'users', null, null, { username, reason: 'User not found' }, req.ip);
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const user = rows[0];
        
        // Check if account is active
        if (!user.is_active) {
            await logAudit(user.id, 'LOGIN_FAILED', 'users', user.id, null, { reason: 'Account inactive' }, req.ip);
            return res.status(401).json({ error: 'Account is deactivated' });
        }
        
        // Check if account is locked
        if (user.failed_login_attempts >= 5) {
            await logAudit(user.id, 'LOGIN_FAILED', 'users', user.id, null, { reason: 'Account locked' }, req.ip);
            return res.status(401).json({ error: 'Account is locked due to too many failed attempts' });
        }
        
        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        
        if (!isPasswordValid) {
            // Increment failed login attempts
            await pool.execute(
                'UPDATE users SET failed_login_attempts = failed_login_attempts + 1 WHERE id = ?',
                [user.id]
            );
            
            await logAudit(user.id, 'LOGIN_FAILED', 'users', user.id, null, { reason: 'Invalid password' }, req.ip);
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Check role
        if (user.role !== role) {
            await logAudit(user.id, 'LOGIN_FAILED', 'users', user.id, null, { reason: 'Role mismatch' }, req.ip);
            return res.status(403).json({ error: 'Role mismatch' });
        }
        
        // Reset failed login attempts and update last login
        await pool.execute(
            'UPDATE users SET failed_login_attempts = 0, last_login = NOW() WHERE id = ?',
            [user.id]
        );
        
        // Generate JWT token
        const token = jwt.sign(
            { 
                id: user.id, 
                username: user.username, 
                email: user.email, 
                role: user.role 
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );
        
        // Log successful login
        await logAudit(user.id, 'LOGIN_SUCCESS', 'users', user.id, null, { token: token.substring(0, 20) + '...' }, req.ip);
        
        res.json({
            message: 'Login successful',
            token: token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/auth/logout', authenticateToken, async (req, res) => {
    try {
        await logAudit(req.user.id, 'LOGOUT', 'users', req.user.id, null, null, req.ip);
        res.json({ message: 'Logout successful' });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'SELECT id, username, email, role, is_active, created_at, last_login FROM users WHERE id = ?',
            [req.user.id]
        );
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        res.json({ user: rows[0] });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Accreditation routes
app.get('/api/accreditation/applications', authenticateToken, apiLimiter, async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;
        
        let query = 'SELECT id, application_code, applicant_name, program_name, application_type, status, submission_date, created_at FROM accreditation_applications WHERE 1=1';
        let params = [];
        
        if (status) {
            query += ' AND status = ?';
            params.push(status);
        }
        
        // Role-based filtering
        if (req.user.role === 'reviewer') {
            query += ' AND reviewer_id = ?';
            params.push(req.user.id);
        } else if (req.user.role === 'public') {
            query += ' AND applicant_email = ?';
            params.push(req.user.email);
        }
        
        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));
        
        const [rows] = await pool.execute(query, params);
        
        // Get total count
        let countQuery = 'SELECT COUNT(*) as total FROM accreditation_applications WHERE 1=1';
        let countParams = [];
        
        if (status) {
            countQuery += ' AND status = ?';
            countParams.push(status);
        }
        
        if (req.user.role === 'reviewer') {
            countQuery += ' AND reviewer_id = ?';
            countParams.push(req.user.id);
        } else if (req.user.role === 'public') {
            countQuery += ' AND applicant_email = ?';
            countParams.push(req.user.email);
        }
        
        const [countRows] = await pool.execute(countQuery, countParams);
        const total = countRows[0].total;
        
        res.json({
            applications: rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: total,
                pages: Math.ceil(total / limit)
            }
        });
        
    } catch (error) {
        console.error('Get applications error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/accreditation/applications', authenticateToken, apiLimiter, async (req, res) => {
    try {
        const {
            applicant_name,
            applicant_email,
            program_name,
            application_type,
            faculty,
            establishment_year,
            address,
            contact_name,
            position,
            phone
        } = req.body;
        
        // Validation
        if (!applicant_name || !applicant_email || !program_name || !application_type) {
            return res.status(400).json({ error: 'Required fields are missing' });
        }
        
        // Generate application code
        const applicationCode = `ACC${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
        
        const [result] = await pool.execute(
            `INSERT INTO accreditation_applications 
            (application_code, applicant_name, applicant_email, program_name, application_type, 
             faculty, establishment_year, address, contact_name, position, phone, status, submission_date) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', NOW())`,
            [
                applicationCode,
                applicant_name,
                applicant_email,
                program_name,
                application_type,
                faculty,
                establishment_year,
                address,
                contact_name,
                position,
                phone
            ]
        );
        
        await logAudit(req.user.id, 'CREATE_APPLICATION', 'accreditation_applications', result.insertId, null, { application_code: applicationCode }, req.ip);
        
        res.status(201).json({
            message: 'Application created successfully',
            application_code: applicationCode,
            id: result.insertId
        });
        
    } catch (error) {
        console.error('Create application error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/accreditation/applications/:id', authenticateToken, apiLimiter, async (req, res) => {
    try {
        const { id } = req.params;
        
        let query = 'SELECT * FROM accreditation_applications WHERE id = ?';
        let params = [id];
        
        // Role-based filtering
        if (req.user.role === 'reviewer') {
            query += ' AND reviewer_id = ?';
            params.push(req.user.id);
        } else if (req.user.role === 'public') {
            query += ' AND applicant_email = ?';
            params.push(req.user.email);
        }
        
        const [rows] = await pool.execute(query, params);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Application not found' });
        }
        
        res.json({ application: rows[0] });
        
    } catch (error) {
        console.error('Get application error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Quality metrics routes
app.get('/api/quality/metrics', authenticateToken, apiLimiter, async (req, res) => {
    try {
        const { category, period_year, period_semester } = req.query;
        
        let query = 'SELECT * FROM quality_metrics WHERE is_published = TRUE';
        let params = [];
        
        if (category) {
            query += ' AND category = ?';
            params.push(category);
        }
        
        if (period_year) {
            query += ' AND period_year = ?';
            params.push(period_year);
        }
        
        if (period_semester) {
            query += ' AND period_semester = ?';
            params.push(period_semester);
        }
        
        query += ' ORDER BY measurement_date DESC';
        
        const [rows] = await pool.execute(query, params);
        
        res.json({ metrics: rows });
        
    } catch (error) {
        console.error('Get quality metrics error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/quality/metrics', authenticateToken, authorizeRoles('admin', 'staff'), apiLimiter, async (req, res) => {
    try {
        const {
            metric_name,
            category,
            value,
            target_value,
            measurement_date,
            period_year,
            period_semester,
            notes,
            data_source
        } = req.body;
        
        // Validation
        if (!metric_name || !category || value === undefined || !measurement_date || !period_year || !period_semester) {
            return res.status(400).json({ error: 'Required fields are missing' });
        }
        
        const [result] = await pool.execute(
            `INSERT INTO quality_metrics 
            (metric_name, category, value, target_value, measurement_date, period_year, period_semester, notes, data_source, is_published) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                metric_name,
                category,
                value,
                target_value,
                measurement_date,
                period_year,
                period_semester,
                notes,
                data_source,
                true
            ]
        );
        
        await logAudit(req.user.id, 'CREATE_METRIC', 'quality_metrics', result.insertId, null, req.body, req.ip);
        
        res.status(201).json({
            message: 'Quality metric created successfully',
            id: result.insertId
        });
        
    } catch (error) {
        console.error('Create quality metric error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Complaints routes
app.get('/api/complaints', authenticateToken, apiLimiter, async (req, res) => {
    try {
        const { status, category, priority, page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;
        
        let query = 'SELECT * FROM complaints WHERE 1=1';
        let params = [];
        
        if (status) {
            query += ' AND status = ?';
            params.push(status);
        }
        
        if (category) {
            query += ' AND category = ?';
            params.push(category);
        }
        
        if (priority) {
            query += ' AND priority = ?';
            params.push(priority);
        }
        
        // Role-based filtering
        if (req.user.role === 'staff') {
            query += ' AND assigned_to = ?';
            params.push(req.user.id);
        } else if (req.user.role === 'public') {
            query += ' AND reporter_email = ?';
            params.push(req.user.email);
        }
        
        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));
        
        const [rows] = await pool.execute(query, params);
        
        res.json({ complaints: rows });
        
    } catch (error) {
        console.error('Get complaints error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/complaints', apiLimiter, async (req, res) => {
    try {
        const {
            reporter_type,
            reporter_name,
            reporter_email,
            reporter_phone,
            is_anonymous,
            category,
            subject,
            description
        } = req.body;
        
        // Validation
        if (!category || !subject || !description) {
            return res.status(400).json({ error: 'Required fields are missing' });
        }
        
        // Generate ticket number
        const ticketNumber = `TKT${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
        
        const [result] = await pool.execute(
            `INSERT INTO complaints 
            (ticket_number, reporter_type, reporter_name, reporter_email, reporter_phone, is_anonymous, category, subject, description) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                ticketNumber,
                reporter_type,
                reporter_name,
                reporter_email,
                reporter_phone,
                is_anonymous || false,
                category,
                subject,
                description
            ]
        );
        
        res.status(201).json({
            message: 'Complaint submitted successfully',
            ticket_number: ticketNumber,
            id: result.insertId
        });
        
    } catch (error) {
        console.error('Create complaint error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// News routes
app.get('/api/news', apiLimiter, async (req, res) => {
    try {
        const { category, page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;
        
        let query = 'SELECT id, title, slug, excerpt, featured_image, category, published_at, created_at FROM news WHERE is_published = TRUE';
        let params = [];
        
        if (category) {
            query += ' AND category = ?';
            params.push(category);
        }
        
        query += ' ORDER BY published_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));
        
        const [rows] = await pool.execute(query, params);
        
        res.json({ news: rows });
        
    } catch (error) {
        console.error('Get news error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/news', authenticateToken, authorizeRoles('admin', 'staff'), apiLimiter, async (req, res) => {
    try {
        const {
            title,
            content,
            excerpt,
            featured_image,
            category,
            meta_keywords,
            meta_description
        } = req.body;
        
        // Validation
        if (!title || !content || !category) {
            return res.status(400).json({ error: 'Required fields are missing' });
        }
        
        // Generate slug
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        
        const [result] = await pool.execute(
            `INSERT INTO news 
            (title, slug, content, excerpt, featured_image, category, author_id, meta_keywords, meta_description) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                title,
                slug,
                content,
                excerpt,
                featured_image,
                category,
                req.user.id,
                meta_keywords,
                meta_description
            ]
        );
        
        await logAudit(req.user.id, 'CREATE_NEWS', 'news', result.insertId, null, req.body, req.ip);
        
        res.status(201).json({
            message: 'News created successfully',
            id: result.insertId,
            slug: slug
        });
        
    } catch (error) {
        console.error('Create news error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Dashboard data
app.get('/api/dashboard/stats', authenticateToken, apiLimiter, async (req, res) => {
    try {
        const [applicationStats] = await pool.execute(
            'SELECT status, COUNT(*) as count FROM accreditation_applications GROUP BY status'
        );
        
        const [qualityMetrics] = await pool.execute(
            'SELECT category, AVG(value) as avg_value FROM quality_metrics WHERE is_published = TRUE GROUP BY category'
        );
        
        const [complaintStats] = await pool.execute(
            'SELECT status, COUNT(*) as count FROM complaints GROUP BY status'
        );
        
        const [recentApplications] = await pool.execute(
            'SELECT application_code, program_name, status, created_at FROM accreditation_applications ORDER BY created_at DESC LIMIT 5'
        );
        
        res.json({
            applications: applicationStats,
            quality: qualityMetrics,
            complaints: complaintStats,
            recent: recentApplications
        });
        
    } catch (error) {
        console.error('Dashboard stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// File upload endpoint
app.post('/api/upload', authenticateToken, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        
        // Generate file hash for integrity
        const fileBuffer = fs.readFileSync(req.file.path);
        const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
        
        // Store file metadata in database
        const [result] = await pool.execute(
            'INSERT INTO documents (application_id, document_type, file_name, file_path, file_size, mime_type, checksum, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
                req.body.application_id || null,
                req.body.document_type || 'other',
                req.file.originalname,
                req.file.path,
                req.file.size,
                req.file.mimetype,
                hash,
                req.user.id
            ]
        );
        
        await logAudit(req.user.id, 'UPLOAD_DOCUMENT', 'documents', result.insertId, null, { file_name: req.file.originalname }, req.ip);
        
        res.json({
            message: 'File uploaded successfully',
            file_id: result.insertId,
            filename: req.file.filename,
            originalname: req.file.originalname,
            size: req.file.size,
            mimetype: req.file.mimetype
        });
        
    } catch (error) {
        console.error('File upload error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        uptime: process.uptime()
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Error:', error);
    
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File size too large' });
        }
        return res.status(400).json({ error: error.message });
    }
    
    res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
async function startServer() {
    try {
        await testConnection();
        
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`Health check: http://localhost:${PORT}/api/health`);
        });
        
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('Shutting down server...');
    try {
        await pool.end();
        console.log('Database pool closed');
        process.exit(0);
    } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
    }
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

// Start the server
startServer();

module.exports = app;