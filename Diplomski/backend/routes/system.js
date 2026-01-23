const express = require('express');
const { getApiHealth, getDatabaseHealth, getSystemStats } = require('../controllers/systemController');
const { authenticateToken } = require('../middlewares/auth');

const router = express.Router();

/**
 * @swagger
 * /api/system/health/api:
 *   get:
 *     summary: API Health Check
 *     description: Check if the API is running and healthy
 *     tags: [System]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                     timestamp:
 *                       type: string
 *                     version:
 *                       type: string
 *                     uptime:
 *                       type: number
 *       500:
 *         description: API health check failed
 */
router.get('/health/api', authenticateToken, getApiHealth);

/**
 * @swagger
 * /api/system/health/database:
 *   get:
 *     summary: Database Health Check
 *     description: Check if the database is connected and healthy
 *     tags: [System]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Database is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                     state:
 *                       type: string
 *                     timestamp:
 *                       type: string
 *                     collections:
 *                       type: object
 *       503:
 *         description: Database is unhealthy
 */
router.get('/health/database', authenticateToken, getDatabaseHealth);

/**
 * @swagger
 * /api/system/stats:
 *   get:
 *     summary: System Statistics
 *     description: Get comprehensive system statistics and metrics
 *     tags: [System]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: System statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     timestamp:
 *                       type: string
 *                     overview:
 *                       type: object
 *                     metrics:
 *                       type: object
 *                     recentActivity:
 *                       type: object
 *       500:
 *         description: Failed to get system statistics
 */
router.get('/stats', authenticateToken, getSystemStats);

module.exports = router;
