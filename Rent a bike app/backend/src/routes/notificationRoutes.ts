import { Router } from 'express';
import * as notificationController from '../controllers/notificationController';
import { authenticate } from '../middleware/auth';
import { notificationRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// All notification routes require authentication
router.use(authenticate);

router.get('/', notificationRateLimiter, notificationController.getNotifications);
router.patch('/:id/read', notificationController.markAsRead);
router.delete('/:id', notificationController.deleteNotification);

export default router;
