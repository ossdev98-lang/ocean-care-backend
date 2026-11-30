import { Router } from 'express';
import { login, logout, me } from '../controllers/auth.js';
import { validate, schemas } from '../middleware/validation.js';

const router = Router();

router.post('/login', validate(schemas.login), login);
router.post('/logout', logout);
router.get('/me', me);

export default router;
