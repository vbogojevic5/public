const express = require('express');
const { 
  getUserProfile, 
  setActiveOrganization, 
  updateUserSettings,
  saveCanvas,
  getCanvases,
  getCanvas,
  updateCanvas,
  deleteCanvas
} = require('../controllers/userController');
const { authenticateToken } = require('../middlewares/auth');

const router = express.Router();

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get user profile
 *     description: Get current user's profile information
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/profile', authenticateToken, getUserProfile);

/**
 * @swagger
 * /api/users/active-organization:
 *   put:
 *     summary: Set active organization
 *     description: Set the user's active organization
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organizationId
 *             properties:
 *               organizationId:
 *                 type: string
 *                 description: Organization ID to set as active
 *     responses:
 *       200:
 *         description: Active organization set successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       404:
 *         description: Organization not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/active-organization', authenticateToken, setActiveOrganization);

/**
 * @swagger
 * /api/users/settings:
 *   put:
 *     summary: Update user settings
 *     description: Update user settings and preferences
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               theme:
 *                 type: string
 *                 enum: [light, dark]
 *                 description: User theme preference
 *               notifications:
 *                 type: object
 *                 description: Notification preferences
 *               language:
 *                 type: string
 *                 description: User language preference
 *     responses:
 *       200:
 *         description: User settings updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       400:
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/settings', authenticateToken, updateUserSettings);

// Canvas routes
router.post('/canvases', authenticateToken, saveCanvas);
router.get('/canvases', authenticateToken, getCanvases);
router.get('/canvases/:canvasId', authenticateToken, getCanvas);
router.put('/canvases/:canvasId', authenticateToken, updateCanvas);
router.delete('/canvases/:canvasId', authenticateToken, deleteCanvas);

module.exports = router;
