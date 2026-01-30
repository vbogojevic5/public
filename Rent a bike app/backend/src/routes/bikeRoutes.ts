import { Router } from 'express';
import * as bikeController from '../controllers/bikeController';
import { authenticate, requireAdmin, optionalAuthenticate } from '../middleware/auth';

const router = Router();

// Public routes (but check authentication if token is provided to determine user role)
router.get('/', optionalAuthenticate, bikeController.getAllBikes);
router.get('/nearby', bikeController.getNearbyBikes);
router.get('/:id', bikeController.getBikeById);

// Admin only routes
router.post('/', authenticate, requireAdmin, bikeController.createBike);
router.put('/:id', authenticate, requireAdmin, bikeController.updateBike);
router.patch('/:id/status', authenticate, requireAdmin, bikeController.updateBikeStatus);
router.get('/:id/qrcode', authenticate, requireAdmin, bikeController.getBikeQRCode);
router.delete('/:id', authenticate, requireAdmin, bikeController.deleteBike);

export default router;
