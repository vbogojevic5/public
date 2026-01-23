const express = require('express');
const { 
  createOrganization, 
  getAllOrganizations, 
  getApprovedOrganizations, 
  approveOrganization, 
  rejectOrganization,
  getAllOrganizationsAdmin,
  getPendingOrganizations,
  getOrganizationById,
  getUserOrganizations,
  kickUser,
  changeMemberRole,
  updateOrganization,
  getOrganizationMembers,
  leaveOrganization,
  getCurrentOrganization,
  blockOrganization,
  deleteOrganization,
  uploadOrganizationAvatar,
  upload
} = require('../controllers/organizationController');
const { authenticateToken } = require('../middlewares/auth');

const router = express.Router();

/**
 * @swagger
 * /api/organizations/create:
 *   post:
 *     summary: Create organization
 *     description: Create a new organization
 *     tags: [Organizations]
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
 *               - name
 *               - description
 *             properties:
 *               name:
 *                 type: string
 *                 description: Organization name
 *               description:
 *                 type: string
 *                 description: Organization description
 *     responses:
 *       201:
 *         description: Organization created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 organization:
 *                   $ref: '#/components/schemas/Organization'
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
router.post('/create', authenticateToken, createOrganization);

/**
 * @swagger
 * /api/organizations/approved:
 *   get:
 *     summary: Get approved organizations
 *     description: Get all approved organizations (public endpoint)
 *     tags: [Organizations]
 *     responses:
 *       200:
 *         description: Approved organizations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 organizations:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Organization'
 */
router.get('/approved', getApprovedOrganizations);

/**
 * @swagger
 * /api/organizations/all:
 *   get:
 *     summary: Get all organizations
 *     description: Get all organizations (authenticated users only)
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Organizations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 organizations:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Organization'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/all', authenticateToken, getAllOrganizations);

/**
 * @swagger
 * /api/organizations/my-organizations:
 *   get:
 *     summary: Get user's organizations
 *     description: Get organizations where the current user is a member
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: User organizations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 organizations:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Organization'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/my-organizations', authenticateToken, getUserOrganizations);

/**
 * @swagger
 * /api/organizations/current:
 *   get:
 *     summary: Get current organization
 *     description: Get the user's currently active organization
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Current organization retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 organization:
 *                   $ref: '#/components/schemas/Organization'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: No active organization found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/current', authenticateToken, getCurrentOrganization);

/**
 * @swagger
 * /api/organizations/admin/all:
 *   get:
 *     summary: Get all organizations (Admin)
 *     description: Get all organizations including pending ones (admin access required)
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: All organizations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 organizations:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Organization'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden (Admin access required)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/admin/all', authenticateToken, getAllOrganizationsAdmin);

/**
 * @swagger
 * /api/organizations/admin/pending:
 *   get:
 *     summary: Get pending organizations (Admin)
 *     description: Get organizations pending approval (admin access required)
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Pending organizations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 organizations:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Organization'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden (Admin access required)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/admin/pending', authenticateToken, getPendingOrganizations);

/**
 * @swagger
 * /api/organizations/{organizationId}:
 *   get:
 *     summary: Get organization by ID
 *     description: Get organization details by organization ID
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Organization retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 organization:
 *                   $ref: '#/components/schemas/Organization'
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
router.get('/:organizationId', authenticateToken, getOrganizationById);

/**
 * @swagger
 * /api/organizations/{organizationId}/members:
 *   get:
 *     summary: Get organization members
 *     description: Get all members of a specific organization
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Organization members retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 members:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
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
router.get('/:organizationId/members', authenticateToken, getOrganizationMembers);

/**
 * @swagger
 * /api/organizations/{organizationId}/approve:
 *   put:
 *     summary: Approve organization (Admin)
 *     description: Approve a pending organization (admin access required)
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID to approve
 *     responses:
 *       200:
 *         description: Organization approved successfully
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
 *       403:
 *         description: Forbidden (Admin access required)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/:organizationId/approve', authenticateToken, approveOrganization);

/**
 * @swagger
 * /api/organizations/{organizationId}/reject:
 *   put:
 *     summary: Reject organization (Admin)
 *     description: Reject a pending organization (admin access required)
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID to reject
 *     responses:
 *       200:
 *         description: Organization rejected successfully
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
 *       403:
 *         description: Forbidden (Admin access required)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/:organizationId/reject', authenticateToken, rejectOrganization);

/**
 * @swagger
 * /api/organizations/update:
 *   put:
 *     summary: Update organization
 *     description: Update current user's organization details
 *     tags: [Organizations]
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
 *               name:
 *                 type: string
 *                 description: Organization name
 *               description:
 *                 type: string
 *                 description: Organization description
 *     responses:
 *       200:
 *         description: Organization updated successfully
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
router.put('/update', authenticateToken, updateOrganization);

/**
 * @swagger
 * /api/organizations/upload-avatar:
 *   post:
 *     summary: Upload organization avatar
 *     description: Upload a profile picture for the current user's organization
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - avatar
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Avatar uploaded successfully
 *       403:
 *         description: Only organization owners can upload avatars
 *       401:
 *         description: Unauthorized
 */
router.post('/upload-avatar', authenticateToken, upload.single('avatar'), uploadOrganizationAvatar);

/**
 * @swagger
 * /api/organizations/kick-user:
 *   post:
 *     summary: Kick user from organization
 *     description: Remove a user from the organization
 *     tags: [Organizations]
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
 *               - userId
 *             properties:
 *               userId:
 *                 type: string
 *                 description: User ID to remove from organization
 *     responses:
 *       200:
 *         description: User kicked successfully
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
router.post('/kick-user', authenticateToken, kickUser);

/**
 * @swagger
 * /api/organizations/change-member-role:
 *   post:
 *     summary: Change member role
 *     description: Change a member's role in the organization (owners only)
 *     tags: [Organizations]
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
 *               - userId
 *               - role
 *             properties:
 *               userId:
 *                 type: string
 *                 description: User ID whose role will be changed
 *               role:
 *                 type: string
 *                 enum: [manager, employee]
 *                 description: New role for the user
 *     responses:
 *       200:
 *         description: Role changed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       400:
 *         description: Bad request
 *       403:
 *         description: Forbidden (Owner access required)
 *       404:
 *         description: User not found
 */
router.post('/change-member-role', authenticateToken, changeMemberRole);

/**
 * @swagger
 * /api/organizations/{organizationId}/leave:
 *   post:
 *     summary: Leave organization
 *     description: Leave the specified organization
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID to leave
 *     responses:
 *       200:
 *         description: Left organization successfully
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
router.post('/:organizationId/leave', authenticateToken, leaveOrganization);

/**
 * @swagger
 * /api/organizations/{orgId}/block:
 *   put:
 *     summary: Block organization
 *     description: Block an organization by setting approved status to false
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Organization blocked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       404:
 *         description: Organization not found
 *       401:
 *         description: Unauthorized
 */
router.put('/:orgId/block', authenticateToken, blockOrganization);

/**
 * @swagger
 * /api/organizations/{orgId}:
 *   delete:
 *     summary: Delete organization
 *     description: Delete an organization and all associated data (cascade deletion)
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Organization deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       404:
 *         description: Organization not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/:orgId', authenticateToken, deleteOrganization);

module.exports = router;
