import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticate, requireAdmin } from '../middleware/authMiddleware.js';
import { drawLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  createParticipantSchema,
  resetPasswordSchema,
  toggleStatusSchema,
  updateEventSchema,
  updateParticipantSchema,
} from '../utils/validators.js';

const router = Router();

// Strict role-based authorization on all admin endpoints.
// Note: No endpoint exists that returns assignment pairs or recipient names.
router.use(authenticate, requireAdmin);

router.get('/summary', adminController.getSummary);
router.get('/participants', adminController.listParticipants);
router.post(
  '/participants',
  validateBody(createParticipantSchema),
  adminController.createParticipant,
);
router.put(
  '/participants/:id',
  validateBody(updateParticipantSchema),
  adminController.updateParticipant,
);
router.patch(
  '/participants/:id',
  validateBody(updateParticipantSchema),
  adminController.updateParticipant,
);
router.delete('/participants/:id', adminController.deleteParticipant);
router.post(
  '/participants/:id/reset-password',
  validateBody(resetPasswordSchema),
  adminController.resetPassword,
);
router.patch(
  '/participants/:id/status',
  validateBody(toggleStatusSchema),
  adminController.toggleStatus,
);

router.put('/event', validateBody(updateEventSchema), adminController.updateEvent);
router.post('/draw', drawLimiter, adminController.generateDraw);

export default router;
