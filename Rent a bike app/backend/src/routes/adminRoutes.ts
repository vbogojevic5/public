import { Router } from 'express';
import * as adminController from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

// Statistics
router.get('/statistics', adminController.getStatistics);
router.get('/statistics/detailed', adminController.getDetailedStatistics);

// Users
router.get('/users', adminController.getAllUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);

// Bikes
router.get('/bikes/locations', adminController.getAllBikeLocations);

// Rentals
router.get('/rentals', adminController.getAllRentals);
router.get('/rentals/:id', adminController.getRentalById);

// Location History
router.get('/location-history', adminController.getAllLocationHistory);
router.get('/location-history/bike/:bikeId', adminController.getBikeLocationHistory);

// Export endpoints
router.get('/export/rentals/csv', adminController.exportRentalsCSV);
router.get('/export/rentals/json', adminController.exportRentalsJSON);
router.get('/export/users/csv', adminController.exportUsersCSV);
router.get('/export/bikes/csv', adminController.exportBikesCSV);

// Scheduler management
router.get('/scheduler/status', adminController.getSchedulerStatus);
router.post('/scheduler/run/:jobName', adminController.runSchedulerJob);

// Admin notifications (new problem reports, new messages)
import * as adminNotificationController from '../controllers/adminNotificationController';
router.get('/notifications', adminNotificationController.getNotifications);
router.patch('/notifications/:id/read', adminNotificationController.markAsRead);

export default router;
