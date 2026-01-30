import { Router } from 'express';
import * as paymentController from '../controllers/paymentController';
import { authenticate } from '../middleware/auth';

const router = Router();

// All payment routes require authentication
router.use(authenticate);

router.post('/add-method', paymentController.addPaymentMethod);
router.get('/methods', paymentController.getPaymentMethods);
router.post('/process', paymentController.processPayment);
router.post('/credits/deposit', paymentController.depositCredits);
router.get('/credits/balance', paymentController.getCreditBalance);
router.delete('/methods/:id', paymentController.deletePaymentMethod);

export default router;
