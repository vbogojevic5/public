import { Router } from 'express';
import * as adminController from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();


router.use(authenticate);
router.use(requireAdmin);


router.get('/statistics', adminController.getStatistics);
router.get('/statistics/detailed', adminController.getDetailedStatistics);


router.get('/users', adminController.getAllUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);


router.get('/bikes/locations', adminController.getAllBikeLocations);


router.get('/rentals', adminController.getAllRentals);
router.get('/rentals/:id', adminController.getRentalById);
router.get('/rentals/:rentalId/location-history', adminController.getRentalLocationHistory);


router.get('/location-history', adminController.getAllLocationHistory);
router.get('/location-history/bike/:bikeId', adminController.getBikeLocationHistory);


router.get('/export/rentals/csv', adminController.exportRentalsCSV);
router.get('/export/rentals/json', adminController.exportRentalsJSON);
router.get('/export/users/csv', adminController.exportUsersCSV);
router.get('/export/users/json', adminController.exportUsersJSON);
router.get('/export/bikes/csv', adminController.exportBikesCSV);


router.get('/scheduler/status', adminController.getSchedulerStatus);
router.post('/scheduler/run/:jobName', adminController.runSchedulerJob);


import * as adminNotificationController from '../controllers/adminNotificationController';
router.get('/notifications', adminNotificationController.getNotifications);
router.patch('/notifications/:id/read', adminNotificationController.markAsRead);

export default router;
