import { Router } from 'express';
import {
  listProducts as listPublicProducts,
  getProductBySlug as getPublicProductBySlug,
} from '../controllers/products.js';
import { listCategories as listPublicCategories } from '../controllers/categories.js';
import { listCertificates as listPublicCertificates } from '../controllers/certificates.js';
import { getSettings as getPublicSettings } from '../controllers/settings.js';
import { submitEnquiry as submitPublicEnquiry } from '../controllers/enquiries.js';
import { validate, schemas } from '../middleware/validation.js';

const router = Router();

// Public products
router.get('/products', listPublicProducts);
router.get('/products/:slug', getPublicProductBySlug);

// Public categories
router.get('/categories', listPublicCategories);

// Public certificates
router.get('/certificates', listPublicCertificates);

// Public settings
router.get('/settings', getPublicSettings);

// Public enquiry
router.post('/enquiries', validate(schemas.enquiry), submitPublicEnquiry);

export default router;
