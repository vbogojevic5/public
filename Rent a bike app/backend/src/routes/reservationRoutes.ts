import { Router } from 'express';
import * as reservationController from '../controllers/reservationController';
import { authenticate } from '../middleware/auth';

const router = Router();

// All reservation routes require authentication
router.use(authenticate);

router.post('/', reservationController.createReservation);
router.get('/active', reservationController.getActiveReservation);
router.delete('/:id', reservationController.cancelReservation);
router.post('/:id/convert', reservationController.convertToRental);

export default router;
