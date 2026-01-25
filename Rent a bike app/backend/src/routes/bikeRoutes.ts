import { Router } from 'express';
import * as bikeController from '../controllers/bikeController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// Public routes
router.get('/', bikeController.getAllBikes);
router.get('/nearby', bikeController.getNearbyBikes);
router.get('/:id', bikeController.getBikeById);

// Admin only routes
router.post('/', authenticate, requireAdmin, bikeController.createBike);
router.put('/:id', authenticate, requireAdmin, bikeController.updateBike);
router.patch('/:id/status', authenticate, requireAdmin, bikeController.updateBikeStatus);

export default router;
