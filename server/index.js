
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config/index.js';
import { sessionMiddleware } from './config/session.js';
import { errorHandler, notFound } from './middleware/error.js';
import { requireAdmin, optionalAdmin } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const app = express();

// Required behind HTTPS/Nginx reverse proxy
app.set('trust proxy', 1);

// Allowed frontend domains
const allowedOrigins = [
  'https://oceancare.co.in',
  'https://www.oceancare.co.in',
];

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: false,
}));

// CORS
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Session
app.use(sessionMiddleware());

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin', optionalAdmin, requireAdmin, adminRoutes);

// Certificate uploads
app.use('/uploads/certificates', (req, res, next) => {
  res.removeHeader('X-Frame-Options');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "frame-ancestors 'self' https://oceancare.co.in https://www.oceancare.co.in"
  );
  next();
});

app.use('/uploads', express.static(config.upload.uploadsDir));

// 404
app.use(notFound);

// Error handler
app.use(errorHandler);

// Initialize and start
async function start() {
  try {
    // Existing admin preserved. No automatic seeding.
    app.listen(config.port, () => {
      console.log(`Server running on port ${config.port}`);
      console.log(`Environment: ${config.nodeEnv}`);
      console.log('CORS enabled for both Ocean Care domains');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

export default app;
