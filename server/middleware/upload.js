import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { config } from '../config/index.js';

const allowedImageMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const allowedDocumentMimeTypes = ['application/pdf'];

const maxFileSize = config.upload.maxFileSize;

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function generateSafeFilename(originalname) {
  const ext = path.extname(originalname).toLowerCase();
  const random = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now();
  return `${timestamp}-${random}${ext}`;
}

const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    ensureDir(path.join(config.upload.uploadsDir, 'products'));
    cb(null, path.join(config.upload.uploadsDir, 'products'));
  },
  filename: (req, file, cb) => {
    cb(null, generateSafeFilename(file.originalname));
  },
});

const documentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    ensureDir(path.join(config.upload.uploadsDir, 'certificates'));
    cb(null, path.join(config.upload.uploadsDir, 'certificates'));
  },
  filename: (req, file, cb) => {
    cb(null, generateSafeFilename(file.originalname));
  },
});

function fileFilter(mimeTypes) {
  return (req, file, cb) => {
    if (mimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type. Allowed: ${mimeTypes.join(', ')}`), false);
    }
  };
}

export const uploadProductImage = multer({
  storage: imageStorage,
  limits: { fileSize: maxFileSize },
  fileFilter: fileFilter(allowedImageMimeTypes),
});

export const uploadCertificateDocument = multer({
  storage: documentStorage,
  limits: { fileSize: maxFileSize },
  fileFilter: fileFilter(allowedDocumentMimeTypes),
});

export const uploadMultipleProductImages = uploadProductImage.array('images', 10);
export const uploadSingleProductImage = uploadProductImage.single('image');
export const uploadSingleCertificate = uploadCertificateDocument.single('certificate_pdf');

export function handleMulterError(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large', code: 'FILE_TOO_LARGE', maxSize: maxFileSize });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Too many files', code: 'TOO_MANY_FILES' });
    }
    return res.status(400).json({ error: err.message, code: 'UPLOAD_ERROR' });
  }
  if (err) {
    return res.status(400).json({ error: err.message, code: 'UPLOAD_ERROR' });
  }
  next();
}

export default { uploadProductImage, uploadCertificateDocument, uploadMultipleProductImages, uploadSingleProductImage, uploadSingleCertificate, handleMulterError };
