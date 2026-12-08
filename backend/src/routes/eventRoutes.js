import { Router } from 'express';
import { getPublicEvent } from '../controllers/eventController.js';

const router = Router();

router.get('/public', getPublicEvent);

export default router;
