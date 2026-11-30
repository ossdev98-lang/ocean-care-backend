import { Router } from 'express';
import {
  listCategories, getCategory, createCategory, updateCategory, deleteCategory,
} from '../controllers/categories.js';
import {
  listProducts, getProduct, createProduct, updateProduct, deleteProduct,
} from '../controllers/products.js';
import { addProductImage, removeProductImage, reorderProductImages } from '../controllers/productImages.js';
import {
  listEnquiries, getEnquiry, updateEnquiryStatus, replyToEnquiry, getDashboardStats,
} from '../controllers/enquiries.js';
import {
  listCertificates, getCertificate, createCertificate, updateCertificate, deleteCertificate,
  uploadCertificateDocument,
} from '../controllers/certificates.js';
import { getSettings, upsertSetting } from '../controllers/settings.js';
import { uploadMultipleProductImages, uploadSingleProductImage, uploadSingleCertificate, handleMulterError } from '../middleware/upload.js';
import { validate, schemas } from '../middleware/validation.js';

const router = Router();

// Dashboard
router.get('/dashboard', getDashboardStats);

// Categories
router.get('/categories', listCategories);
router.get('/categories/:id', getCategory);
router.post('/categories', validate(schemas.category), createCategory);
router.put('/categories/:id', validate(schemas.category), updateCategory);
router.delete('/categories/:id', deleteCategory);

// Products
router.get('/products', listProducts);
router.get('/products/:id', getProduct);
router.post('/products', validate(schemas.product), createProduct);
router.put('/products/:id', validate(schemas.product), updateProduct);
router.delete('/products/:id', deleteProduct);

// Product images
router.post('/products/:id/images', uploadMultipleProductImages, handleMulterError, addProductImage);
router.delete('/products/images/:id', removeProductImage);
router.post('/products/:id/images/reorder', reorderProductImages);

// Certificate image upload (separate route)
router.post('/certificates/:id/upload', uploadSingleCertificate, handleMulterError, (req, res) => {
  return uploadCertificateDocument(req, res);
});

// Enquiries
router.get('/enquiries', listEnquiries);
router.get('/enquiries/:id', getEnquiry);
router.patch('/enquiries/:id/status', updateEnquiryStatus);
router.post('/enquiries/:id/reply', validate(schemas.enquiryReply), replyToEnquiry);

// Certificates
router.get('/certificates', listCertificates);
router.get('/certificates/:id', getCertificate);
router.post('/certificates', validate(schemas.certificate), createCertificate);
router.put('/certificates/:id', validate(schemas.certificate), updateCertificate);
router.delete('/certificates/:id', deleteCertificate);

// Settings
router.get('/settings', getSettings);
router.put('/settings', upsertSetting);

export default router;
