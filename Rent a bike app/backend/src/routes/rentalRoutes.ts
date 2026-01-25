import { Router } from 'express';
import * as rentalController from '../controllers/rentalController';
import { authenticate } from '../middleware/auth';

const router = Router();

// All rental routes require authentication
router.use(authenticate);

router.post('/start', rentalController.startRental);
router.get('/active', rentalController.getActiveRental);
router.post('/end', rentalController.endRental);
router.get('/history', rentalController.getRentalHistory);
router.post('/:rentalId/pause', rentalController.pauseRental);
router.post('/:rentalId/resume', rentalController.resumeRental);

export default router;
