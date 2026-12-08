import { Router } from 'express';
import * as memberController from '../controllers/memberController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { revealLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/status', memberController.getStatus);
router.post('/reveal', revealLimiter, memberController.revealAssignment);

export default router;
