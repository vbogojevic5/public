const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/auth');
const {
  getInvitationsByEmail,
  createInvitation,
  acceptInvitation,
  declineInvitation,
  getOrganizationInvitations,
  cancelInvitation
} = require('../controllers/organizationInvitationController');

/**
 * @swagger
 * /api/invitations/email/{email}:
 *   get:
 *     summary: Get invitations by email
 *     description: Get all invitations for a specific email address (public endpoint)
 *     tags: [Organization Invitations]
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email address to check for invitations
 *     responses:
 *       200:
 *         description: Invitations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 invitations:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/OrganizationInvitation'
 */
router.get('/email/:email', getInvitationsByEmail);

/**
 * @swagger
 * /api/invitations:
 *   post:
 *     summary: Create organization invitation
 *     description: Create an invitation to join an organization
 *     tags: [Organization Invitations]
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
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email address to invite
 *               role:
 *                 type: string
 *                 enum: [member, admin]
 *                 description: Role to assign to the invited user
 *     responses:
 *       201:
 *         description: Invitation created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 invitation:
 *                   $ref: '#/components/schemas/OrganizationInvitation'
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
router.post('/', authenticateToken, createInvitation);

/**
 * @swagger
 * /api/invitations/{invitationId}/accept:
 *   post:
 *     summary: Accept invitation
 *     description: Accept an organization invitation
 *     tags: [Organization Invitations]
 *     parameters:
 *       - in: path
 *         name: invitationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Invitation ID
 *     responses:
 *       200:
 *         description: Invitation accepted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       404:
 *         description: Invitation not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       400:
 *         description: Invitation already processed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/:invitationId/accept', acceptInvitation);

/**
 * @swagger
 * /api/invitations/{invitationId}/decline:
 *   post:
 *     summary: Decline invitation
 *     description: Decline an organization invitation
 *     tags: [Organization Invitations]
 *     parameters:
 *       - in: path
 *         name: invitationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Invitation ID
 *     responses:
 *       200:
 *         description: Invitation declined successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       404:
 *         description: Invitation not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       400:
 *         description: Invitation already processed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/:invitationId/decline', declineInvitation);

/**
 * @swagger
 * /api/invitations/organization:
 *   get:
 *     summary: Get organization invitations
 *     description: Get all invitations for the current user's organization
 *     tags: [Organization Invitations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Organization invitations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 invitations:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/OrganizationInvitation'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/organization', authenticateToken, getOrganizationInvitations);

/**
 * @swagger
 * /api/invitations/{invitationId}:
 *   delete:
 *     summary: Cancel invitation
 *     description: Cancel an organization invitation
 *     tags: [Organization Invitations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: invitationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Invitation ID
 *     responses:
 *       200:
 *         description: Invitation cancelled successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       404:
 *         description: Invitation not found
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
router.delete('/:invitationId', authenticateToken, cancelInvitation);

module.exports = router;
