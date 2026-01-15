require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const CPUMonitor = require('./services/cpuMonitor');
const { initializeScheduledJobs } = require('./controllers/messageController');

/**
 * Initialize Express App
 */
const app = express();

/**
 * Middleware
 */
// Configure Helmet to allow file uploads
app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP for file uploads
    crossOriginEmbedderPolicy: false,
}));

// CORS Configuration with verbose options
app.use(cors({
    origin: '*', // Allow all origins (change in production)
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

app.use(compression()); // Compress responses
app.use(morgan('dev')); // Logging
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

/**
 * Rate Limiting (skip for file upload endpoint)
 */
const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    message: 'Too many requests from this IP, please try again later.',
    // Skip rate limiting for upload endpoint
    skip: (req) => req.path === '/api/policies/upload'
});
app.use('/api/', limiter);

// Add request logging for debugging
app.use((req, res, next) => {
    console.log(`📨 ${req.method} ${req.path}`);
    if (req.file) {
        console.log(`📎 File: ${req.file.originalname}`);
    }
    next();
});

/**
 * Routes
 */
app.use('/api/policies', require('./routes/policyRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));

/**
 * Health Check Route
 */
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

/**
 * Test Route
 */
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Policy Management API',
        version: '1.0.0',
        endpoints: {
            policies: {
                upload: 'POST /api/policies/upload',
                search: 'GET /api/policies/search?username=John',
                aggregate: 'GET /api/policies/aggregate'
            },
            messages: {
                schedule: 'POST /api/messages/schedule',
                list: 'GET /api/messages/scheduled',
                cancel: 'DELETE /api/messages/scheduled/:id'
            }
        }
    });
});

/**
 * Error Handler (must be last middleware)
 */
app.use(errorHandler);

/**
 * Server Configuration
 */
const PORT = process.env.PORT || 5000;

/**
 * Initialize CPU Monitor
 */
const cpuMonitor = new CPUMonitor(
    parseInt(process.env.CPU_THRESHOLD) || 70,
    parseInt(process.env.CPU_CHECK_INTERVAL) || 5000
);

/**
 * Start Server
 */
const startServer = async () => {
    try {
        // Connect to Database
        await connectDB();

        // Initialize scheduled jobs from database
        await initializeScheduledJobs();

        // Start Express server
        app.listen(PORT, () => {
            console.log('');
            console.log('═══════════════════════════════════════════════════════');
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`🌐 API URL: http://localhost:${PORT}`);
            console.log('═══════════════════════════════════════════════════════');
            console.log('');
            console.log('📋 Available Endpoints:');
            console.log('   POST   /api/policies/upload           - Upload CSV/XLSX');
            console.log('   GET    /api/policies/search?username  - Search by username');
            console.log('   GET    /api/policies/aggregate        - Aggregated policies');
            console.log('   POST   /api/messages/schedule         - Schedule message');
            console.log('   GET    /api/messages/scheduled        - List scheduled messages');
            console.log('   DELETE /api/messages/scheduled/:id    - Cancel scheduled message');
            console.log('');
            console.log('═══════════════════════════════════════════════════════');
            console.log('');

            // Display system info
            const sysInfo = cpuMonitor.getSystemInfo();
            console.log('💻 System Information:');
            console.log(`   Platform: ${sysInfo.platform}`);
            console.log(`   CPU Cores: ${sysInfo.cpuCores}`);
            console.log(`   Total Memory: ${sysInfo.totalMemory}`);
            console.log(`   Free Memory: ${sysInfo.freeMemory}`);
            console.log('');

            // Start CPU monitoring
            cpuMonitor.start();
        });

    } catch (error) {
        console.error('❌ Server startup failed:', error);
        process.exit(1);
    }
};

/**
 * Graceful Shutdown
 */
process.on('SIGTERM', () => {
    console.log('⚠️  SIGTERM received. Shutting down gracefully...');
    cpuMonitor.stop();
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('\n⚠️  SIGINT received. Shutting down gracefully...');
    cpuMonitor.stop();
    process.exit(0);
});

/**
 * Unhandled Promise Rejections
 */
process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled Promise Rejection:', err);
    cpuMonitor.stop();
    process.exit(1);
});

// Start the server
startServer();
