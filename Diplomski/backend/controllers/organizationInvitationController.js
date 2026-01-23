const OrganizationInvitation = require('../models/OrganizationInvitation');
const Organization = require('../models/Organization');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const notificationUtils = require('../utils/notificationUtils');

// Get invitations by email (for unregistered users)
const getInvitationsByEmail = async (req, res) => {
  try {
    const { email } = req.params;

    const invitations = await OrganizationInvitation.getUserInvitations(email);

    res.json({
      success: true,
      data: {
        invitations: invitations.map(inv => ({
          _id: inv._id,
          organization_id: inv.organization_id._id,
          organization_name: inv.organization_id.name,
          invited_by: inv.invited_by._id,
          invited_by_name: `${inv.invited_by.first_name} ${inv.invited_by.last_name}`,
          role: inv.role,
          is_team_manager: inv.is_team_manager,
          message: inv.message,
          expires_at: inv.expires_at,
          created_at: inv.created_at
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching invitations:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching invitations',
      error: error.message
    });
  }
};

// Create invitation (managers only)
const createInvitation = async (req, res) => {
  try {
    const { active_organization_id, user_id, type, organizations } = req.user;
    const { email, role = 'employee', is_team_manager = false, message } = req.body;

    // Check permissions (only managers and owners can invite)
    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!userOrg || !['owner', 'manager'].includes(userOrg.role) && type !== 'system_admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to create invitations'
      });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (!existingUser) {
      return res.status(200).json({
        success: false,
        message: 'User doesn\'t exist'
      });
    }

    // Check if user is already in the organization
    const isAlreadyMember = existingUser.organizations.some(
      org => org.organization_id.toString() === active_organization_id.toString()
    );
    if (isAlreadyMember) {
      return res.status(400).json({
        success: false,
        message: 'User is already a member of this organization'
      });
    }

    // Check if there's already a pending invitation for this email
    const existingInvitation = await OrganizationInvitation.findOne({
      organization_id: active_organization_id,
      invited_user_email: email.toLowerCase(),
      status: 'pending'
    });

    if (existingInvitation) {
      return res.status(400).json({
        success: false,
        message: 'A pending invitation already exists for this email'
      });
    }

    // Create invitation
    const invitation = await OrganizationInvitation.createInvitation({
      organization_id: active_organization_id,
      invited_by: user_id,
      invited_user_email: email.toLowerCase(),
      role,
      is_team_manager,
      message
    });

    // Populate for response
    await invitation.populate([
      { path: 'organization_id', select: 'name description' },
      { path: 'invited_by', select: 'first_name last_name username email' }
    ]);

    // Log activity
    await ActivityLog.logActivity({
      organization_id: active_organization_id,
      user_id,
      action: 'organization_member_added',
      entity_type: 'organization',
      entity_id: active_organization_id,
      entity_name: `Invitation to ${email}`,
      metadata: { email, role, is_team_manager, invitation_id: invitation._id }
    });

    // Create notification for the user
    await notificationUtils.createNotificationIfEnabled({
      user_id: existingUser._id,
      type: 'organization_invitation',
      title: 'Organization Invitation',
      message: `You have been invited to join ${invitation.organization_id.name} as ${role}`,
      related_entity: { type: 'organization', id: active_organization_id },
      metadata: {
        invitation_id: invitation._id,
        organization_id: active_organization_id,
        organization_name: invitation.organization_id.name,
        role: role
      }
    });

    res.status(201).json({
      success: true,
      message: 'Invitation created successfully',
      data: { invitation }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating invitation',
      error: error.message
    });
  }
};

// Accept invitation
const acceptInvitation = async (req, res) => {
  try {
    const { invitationId } = req.params;
    const user_id = req.user?.id || req.body.user_id; // Get from JWT token first, fallback to body

    if (!user_id) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const invitation = await OrganizationInvitation.findById(invitationId);
    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invitation not found'
      });
    }

    if (!invitation.canBeAccepted()) {
      return res.status(400).json({
        success: false,
        message: 'Invitation cannot be accepted (expired or not pending)'
      });
    }

    // Accept invitation
    await invitation.accept(user_id);

    // Add user to organization
    const user = await User.findById(user_id);
    if (user) {
      user.organizations.push({
        organization_id: invitation.organization_id,
        role: invitation.role,
        is_team_manager: invitation.is_team_manager,
        joined_at: new Date()
      });

      // Set as active organization if it's their first
      if (!user.settings?.active_organization_id) {
        user.settings = user.settings || {};
        user.settings.active_organization_id = invitation.organization_id;
      }

      await user.save();

      // Increment organization member count
      await Organization.incrementMemberCount(invitation.organization_id);

      // Log activity
      await ActivityLog.logActivity({
        organization_id: invitation.organization_id,
        user_id,
        action: 'organization_member_added',
        entity_type: 'organization',
        entity_id: invitation.organization_id,
        entity_name: `Accepted invitation to organization`
      });

      // Create notification for the inviter
      await notificationUtils.createNotificationIfEnabled({
        user_id: invitation.invited_by,
        type: 'invitation_accepted',
        title: 'Invitation Accepted',
        message: `${user.first_name} ${user.last_name} accepted your invitation to join the organization`,
        related_entity: { type: 'organization', id: invitation.organization_id },
        metadata: {
          invitation_id: invitation._id,
          organization_id: invitation.organization_id,
          accepted_by: user_id
        }
      });

      // Update any existing organization_invitation notifications for this invitation
      await Notification.updateMany(
        { 
          user_id: user_id,
          type: 'organization_invitation',
          'metadata.invitation_id': invitation._id
        },
        {
          type: 'invitation_accepted',
          title: 'Invitation Accepted',
          message: `You have successfully joined ${invitation.organization_id.name}`,
          metadata: {
            ...invitation.metadata,
            status: 'accepted',
            processed_at: new Date()
          }
        }
      );
    }

    res.json({
      success: true,
      message: 'Invitation accepted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error accepting invitation',
      error: error.message
    });
  }
};

// Decline invitation
const declineInvitation = async (req, res) => {
  try {
    const { invitationId } = req.params;
    const user_id = req.user?.id || req.body.user_id; // Get from JWT token first, fallback to body

    if (!user_id) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const invitation = await OrganizationInvitation.findById(invitationId);
    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invitation not found'
      });
    }

    if (invitation.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Invitation is not pending'
      });
    }

    await invitation.decline();

    // Update any existing organization_invitation notifications for this invitation
    await Notification.updateMany(
      { 
        user_id: user_id,
        type: 'organization_invitation',
        'metadata.invitation_id': invitation._id
      },
      {
        type: 'invitation_declined',
        title: 'Invitation Declined',
        message: `You have declined the invitation to join the organization`,
        metadata: {
          ...invitation.metadata,
          status: 'declined',
          processed_at: new Date()
        }
      }
    );

    res.json({
      success: true,
      message: 'Invitation declined successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error declining invitation',
      error: error.message
    });
  }
};

// Get organization invitations (managers only)
const getOrganizationInvitations = async (req, res) => {
  try {
    const { active_organization_id, user_id, type, organizations } = req.user;
    const { status = 'pending', page = 1, limit = 20 } = req.query;

    // Check permissions
    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!userOrg || !['owner', 'manager'].includes(userOrg.role) && type !== 'system_admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to view invitations'
      });
    }

    const query = { organization_id: active_organization_id };
    if (status !== 'all') {
      query.status = status;
    }

    const invitations = await OrganizationInvitation.find(query)
      .populate('invited_by', 'first_name last_name username email')
      .sort({ created_at: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await OrganizationInvitation.countDocuments(query);

    res.json({
      success: true,
      data: {
        invitations,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching invitations',
      error: error.message
    });
  }
};

// Cancel invitation (managers only)
const cancelInvitation = async (req, res) => {
  try {
    const { invitationId } = req.params;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const invitation = await OrganizationInvitation.findById(invitationId);
    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invitation not found'
      });
    }

    // Check permissions
    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!userOrg || !['owner', 'manager'].includes(userOrg.role) && type !== 'system_admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to cancel invitations'
      });
    }

    if (invitation.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending invitations can be cancelled'
      });
    }

    invitation.status = 'declined';
    invitation.declined_at = new Date();
    await invitation.save();

    // Log activity
    await ActivityLog.logActivity({
      organization_id: active_organization_id,
      user_id,
      action: 'organization_member_removed',
      entity_type: 'organization',
      entity_id: active_organization_id,
      entity_name: `Cancelled invitation to ${invitation.invited_user_email}`
    });

    res.json({
      success: true,
      message: 'Invitation cancelled successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error cancelling invitation',
      error: error.message
    });
  }
};

module.exports = {
  getInvitationsByEmail,
  createInvitation,
  acceptInvitation,
  declineInvitation,
  getOrganizationInvitations,
  cancelInvitation
};
