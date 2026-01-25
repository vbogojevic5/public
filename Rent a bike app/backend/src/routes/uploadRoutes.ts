import { Router } from 'express';
import * as uploadController from '../controllers/uploadController';
import { authenticate } from '../middleware/auth';
import { uploadRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// All upload routes require authentication
router.use(authenticate);
router.use(uploadRateLimiter);

router.post('/', uploadController.uploadSingle, uploadController.uploadImage);

export default router;
