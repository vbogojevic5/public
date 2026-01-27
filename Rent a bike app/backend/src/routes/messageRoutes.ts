import { Router } from 'express';
import * as messageController from '../controllers/messageController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { notificationRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// User routes
router.post('/', authenticate, messageController.sendMessage);
router.get('/', authenticate, messageController.getMessages);
router.get('/unread-count', authenticate, notificationRateLimiter, messageController.getUnreadCount);

// Admin routes
router.get('/all', authenticate, requireAdmin, messageController.getAllUserMessages);
router.post('/:userId', authenticate, requireAdmin, messageController.sendAdminMessage);

export default router;
