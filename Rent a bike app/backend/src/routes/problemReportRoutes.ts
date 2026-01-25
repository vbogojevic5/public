import { Router } from 'express';
import * as problemReportController from '../controllers/problemReportController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// User routes
router.post('/', authenticate, problemReportController.createProblemReport);
router.get('/', authenticate, problemReportController.getUserProblemReports);

// Admin routes
router.get('/all', authenticate, requireAdmin, problemReportController.getAllProblemReports);
router.patch('/:id/status', authenticate, requireAdmin, problemReportController.updateProblemReportStatus);

export default router;
