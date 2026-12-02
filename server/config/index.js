import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:5000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'ocean_care',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  },
  session: {
    secret: process.env.SESSION_SECRET || 'change-me-in-production',
    cookieName: process.env.SESSION_COOKIE_NAME || 'oc_session',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || process.env.SMTP_KEY || '',
    fromName: process.env.SMTP_FROM_NAME || 'A & H MEDICARE',
    fromEmail: process.env.SMTP_FROM_EMAIL || '',
  },
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880', 10),
    uploadsDir: process.env.UPLOADS_DIR || 'server/uploads',
  },
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@ocean-care.com',
    password: process.env.ADMIN_PASSWORD || 'Admin123!',
  },
};

export default config;
