import { Router } from 'express';
import { changePassword, getCurrentUser, login, logout } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { changePasswordSchema, loginSchema } from '../validators/auth.validator';

const router = Router();

router.post('/login', validateBody(loginSchema), login);
router.get('/me', authenticate, getCurrentUser);
router.post('/change-password', authenticate, validateBody(changePasswordSchema), changePassword);
router.post('/logout', authenticate, logout);

export default router;
