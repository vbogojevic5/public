import { Router } from 'express';
import * as parkingZoneController from '../controllers/parkingZoneController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();


router.get('/', parkingZoneController.getAllParkingZones);
router.get('/nearest', parkingZoneController.getNearestZones);
router.post('/validate', parkingZoneController.validateLocation);
router.get('/:id', parkingZoneController.getParkingZoneById);


router.post('/', authenticate, requireAdmin, parkingZoneController.createParkingZone);
router.put('/:id', authenticate, requireAdmin, parkingZoneController.updateParkingZone);
router.delete('/:id', authenticate, requireAdmin, parkingZoneController.deleteParkingZone);

export default router;
