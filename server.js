
const express = require('express');
const session = require('express-session');
const { Pool } = require('pg');
const PgSession = require('connect-pg-simple')(session);
const bcrypt = require('bcryptjs');
const cors = require('cors');
const path = require('path');

const app = express();

// Render provides PORT automatically.
// Aiven's database port belongs in DB_PORT.
const PORT = Number(process.env.PORT || 3000);

const DB_HOST = process.env.DB_HOST;
const DB_PORT = Number(process.env.DB_PORT || 5432);
const DB_USER = process.env.DB_USER;
const DB_PASSWORD = process.env.DB_PASSWORD;
const DB_NAME = process.env.DB_NAME;
const SESSION_SECRET = process.env.SESSION_SECRET;
const FRONTEND_URL = process.env.FRONTEND_URL || '';

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

// Allow your frontend to communicate with this backend.
const allowedOrigins = FRONTEND_URL
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // Requests without an Origin header include same-origin requests.
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true
}));

// Check that required database settings exist.
if (!DB_HOST || !DB_USER || !DB_PASSWORD || !DB_NAME || !SESSION_SECRET) {
    console.error('Missing required environment variables.');
    process.exit(1);
}

// Aiven PostgreSQL connection.
const pool = new Pool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    ssl: {
        // TLS encryption enabled. For certificate verification,
        // configure Aiven's CA certificate instead.
        rejectUnauthorized: false
    },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000
});

// Store login sessions in PostgreSQL instead of memory.
const sessionStore = new PgSession({
    pool: pool,
    tableName: 'user_sessions',
    createTableIfMissing: true
});

const isProduction = process.env.NODE_ENV === 'production';
const isCrossSite = isProduction && allowedOrigins.length > 0;

app.use(session({
    name: 'plsp.sid',
    secret: SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 8 * 60 * 60 * 1000,
        httpOnly: true,
        secure: isProduction,
        sameSite: isCrossSite ? 'none' : 'lax'
    }
}));

function sendError(res, status, message) {
    return res.status(status).json({
        success: false,
        message
    });
}

// API: REGISTER, LOGIN, UPDATE PROFILE, LOGOUT
app.post('/api', async (req, res) => {
    const action = String(req.query.action || '');
    const data = req.body || {};

    try {
        // REGISTER
        if (action === 'register') {
            const id = String(data.student_id || '').trim();
            const name = String(data.name || '').trim();
            const course = String(data.course || '').trim();
            const year = String(data.year_level || '').trim();
            const section = String(data.section || 'A')
                .trim()
                .toUpperCase();
            const password = String(data.password || '');

            if (
                !/^\d{2}-\d{5}$/.test(id) ||
                name.length < 2 ||
                !course ||
                !['1st Year', '2nd Year', '3rd Year', '4th Year'].includes(year) ||
                password.length < 6 ||
                section.length > 3
            ) {
                return sendError(
                    res,
                    422,
                    'Please check your details. Student ID must be YY-NNNNN and password must be at least 6 characters.'
                );
            }

            const existing = await pool.query(
                'SELECT student_id FROM students WHERE student_id = $1 LIMIT 1',
                [id]
            );

            if (existing.rows.length > 0) {
                return sendError(
                    res,
                    409,
                    'This Student ID is already registered.'
                );
            }

            const passwordHash = await bcrypt.hash(password, 12);

            await pool.query(
                `INSERT INTO students
                (student_id, full_name, course, year_level, section, password_hash, status)
                VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [id, name, course, year, section, passwordHash, 'Active']
            );

            return res.status(201).json({
                success: true,
                message: 'Registration successful.'
            });
        }

        // LOGIN
        if (action === 'login') {
            const id = String(data.student_id || '').trim();
            const password = String(data.password || '');

            const result = await pool.query(
                `SELECT student_id, full_name, course, year_level,
                        section, password_hash
                 FROM students
                 WHERE student_id = $1 AND status = $2
                 LIMIT 1`,
                [id, 'Active']
            );

            const student = result.rows[0];

            if (
                !student ||
                !(await bcrypt.compare(password, student.password_hash))
            ) {
                return sendError(
                    res,
                    401,
                    'Incorrect Student ID or password.'
                );
            }

            // Create a fresh session after successful login.
            await new Promise((resolve, reject) => {
                req.session.regenerate(err => {
                    if (err) return reject(err);
                    resolve();
                });
            });

            req.session.studentId = student.student_id;

            return res.json({
                success: true,
                user: {
                    id: student.student_id,
                    name: student.full_name,
                    course: student.course,
                    year: student.year_level,
                    sec: student.section
                }
            });
        }

        // UPDATE PROFILE
        if (action === 'update_profile') {
            if (!req.session.studentId) {
                return sendError(res, 401, 'Please sign in again.');
            }

            const name = String(data.name || '').trim();
            const course = String(data.course || '').trim();
            const year = String(data.year || '').trim();
            const section = String(data.section || 'A')
                .trim()
                .toUpperCase();

            if (
                name.length < 2 ||
                !course ||
                !['1st Year', '2nd Year', '3rd Year', '4th Year'].includes(year) ||
                section.length > 3
            ) {
                return sendError(
                    res,
                    422,
                    'Please enter valid profile details.'
                );
            }

            await pool.query(
                `UPDATE students
                 SET full_name = $1,
                     course = $2,
                     year_level = $3,
                     section = $4,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE student_id = $5`,
                [name, course, year, section, req.session.studentId]
            );

            return res.json({
                success: true,
                user: {
                    id: req.session.studentId,
                    name,
                    course,
                    year,
                    sec: section
                }
            });
        }

        // LOGOUT
        if (action === 'logout') {
            return req.session.destroy(err => {
                if (err) {
                    return sendError(res, 500, 'Could not log out.');
                }

                res.clearCookie('plsp.sid');
                return res.json({ success: true });
            });
        }

        return sendError(res, 404, 'Unknown API action.');

    } catch (err) {
        console.error('API error:', err.message);

        if (err.code === '23505') {
            return sendError(
                res,
                409,
                'This Student ID is already registered.'
            );
        }

        return sendError(
            res,
            500,
            'Server or database error. Check your Aiven settings and database tables.'
        );
    }
});

// Serve your website files.
app.use(express.static(path.join(__dirname)));

app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Test the database before starting the server.
async function startServer() {
    try {
        const result = await pool.query('SELECT NOW()');

        console.log('Connected to Aiven PostgreSQL.');
        console.log('Database time:', result.rows[0].now);

        app.listen(PORT, () => {
            console.log(`PLSP ONE is running on port ${PORT}`);
        });
    } catch (err) {
        console.error('Could not connect to Aiven PostgreSQL:');
        console.error(err.message);
        process.exit(1);
    }
}

startServer();
