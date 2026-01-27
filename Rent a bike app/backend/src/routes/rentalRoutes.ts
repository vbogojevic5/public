import { Router } from 'express';
import * as rentalController from '../controllers/rentalController';
import { authenticate } from '../middleware/auth';

const router = Router();

// All rental routes require authentication
router.use(authenticate);

// Core rental operations
router.post('/start', rentalController.startRental);
router.get('/active', rentalController.getActiveRental);
router.post('/end', rentalController.endRental);
router.get('/history', rentalController.getRentalHistory);
router.post('/:rentalId/pause', rentalController.pauseRental);
router.post('/:rentalId/resume', rentalController.resumeRental);

// Location tracking
router.post('/:rentalId/location', rentalController.updateLocation);
router.get('/:rentalId/location-history', rentalController.getRentalLocationHistory);
router.get('/location-history/me', rentalController.getUserLocationHistory);

export default router;
