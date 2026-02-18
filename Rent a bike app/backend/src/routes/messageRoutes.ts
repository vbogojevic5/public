import { Router } from 'express';
import * as messageController from '../controllers/messageController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { notificationRateLimiter, adminRateLimiter } from '../middleware/rateLimiter';

const router = Router();


router.post('/', authenticate, messageController.sendMessage);
router.get('/', authenticate, messageController.getMessages);
router.get('/unread-count', authenticate, notificationRateLimiter, messageController.getUnreadCount);


router.get('/all', authenticate, requireAdmin, adminRateLimiter, messageController.getAllUserMessages);
router.get('/user/:userId', authenticate, requireAdmin, adminRateLimiter, messageController.getMessagesForUser);
router.post('/:userId', authenticate, requireAdmin, adminRateLimiter, messageController.sendAdminMessage);

export default router;
