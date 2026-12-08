import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { bootstrapLimiter, loginLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { bootstrapAdminSchema, loginSchema } from '../utils/validators.js';

const router = Router();

// Invite-only authentication — no public registration route
router.post('/login', loginLimiter, validateBody(loginSchema), authController.login);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);

// One-time admin bootstrap protected by ADMIN_BOOTSTRAP_SECRET
router.post(
  '/bootstrap-admin',
  bootstrapLimiter,
  validateBody(bootstrapAdminSchema),
  authController.bootstrapAdmin,
);

export default router;
