const Notification = require('../models/Notification');
const OrganizationInvitation = require('../models/OrganizationInvitation');
const User = require('../models/User');
const Organization = require('../models/Organization');
const notificationUtils = require('../utils/notificationUtils');

// Get user notifications
const getNotifications = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { 
      limit = 20, 
      offset = 0, 
      unread_only = false, 
      type, 
      priority 
    } = req.query;

    const options = {
      limit: parseInt(limit),
      offset: parseInt(offset),
      unread_only: unread_only === 'true',
      type,
      priority
    };

    let notifications = await Notification.getUserNotifications(user_id, options);
    const unreadCount = await Notification.getUnreadCount(user_id);

    // Populate metadata with user and organization data
    const notificationsArray = notifications.map(notif => notif.toObject());
    
    // Get unique IDs for comment authors and organizations from metadata
    const commentAuthorIds = new Set();
    const organizationIds = new Set();
    
    notificationsArray.forEach(notif => {
      if (notif.metadata) {
        if (notif.metadata.comment_author && typeof notif.metadata.comment_author === 'string') {
          commentAuthorIds.add(notif.metadata.comment_author);
        }
        if (notif.metadata.organization_id && typeof notif.metadata.organization_id === 'string') {
          organizationIds.add(notif.metadata.organization_id);
        }
      }
    });

    // Fetch users and organizations in parallel
    const [commentAuthors, organizations] = await Promise.all([
      commentAuthorIds.size > 0 
        ? User.find({ _id: { $in: Array.from(commentAuthorIds) } })
            .select('first_name last_name username email')
        : [],
      organizationIds.size > 0
        ? Organization.find({ _id: { $in: Array.from(organizationIds) } })
            .select('name')
        : []
    ]);

    // Create lookup maps
    const commentAuthorMap = new Map();
    commentAuthors.forEach(user => {
      commentAuthorMap.set(user._id.toString(), {
        _id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        email: user.email
      });
    });

    const organizationMap = new Map();
    organizations.forEach(org => {
      organizationMap.set(org._id.toString(), {
        _id: org._id,
        name: org.name
      });
    });

    // Enrich notifications with populated data
    const enrichedNotifications = notificationsArray.map(notif => {
      const enriched = { ...notif };
      
      if (enriched.metadata) {
        // Add comment author data
        if (enriched.metadata.comment_author) {
          const authorId = typeof enriched.metadata.comment_author === 'string' 
            ? enriched.metadata.comment_author 
            : enriched.metadata.comment_author._id?.toString();
          
          if (authorId && commentAuthorMap.has(authorId)) {
            enriched.metadata.comment_author_data = commentAuthorMap.get(authorId);
          }
        }
        
        // Add organization data
        if (enriched.metadata.organization_id) {
          const orgId = typeof enriched.metadata.organization_id === 'string'
            ? enriched.metadata.organization_id
            : enriched.metadata.organization_id._id?.toString();
          
          if (orgId && organizationMap.has(orgId)) {
            enriched.metadata.organization_data = organizationMap.get(orgId);
          }
        }
        
        // Use organization_name from metadata if organization_data not found
        if (enriched.type === 'invitation_accepted' && !enriched.metadata.organization_data && enriched.metadata.organization_name) {
          enriched.metadata.organization_data = {
            name: enriched.metadata.organization_name
          };
        }
      }
      
      return enriched;
    });

    res.json({
      success: true,
      data: {
        notifications: enrichedNotifications,
        unread_count: unreadCount,
        pagination: {
          current: Math.floor(offset / limit) + 1,
          pages: Math.ceil(enrichedNotifications.length / limit),
          total: enrichedNotifications.length
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching notifications',
      error: error.message
    });
  }
};

// Get unread count
const getUnreadCount = async (req, res) => {
  try {
    const { user_id } = req.user;
    const count = await Notification.getUnreadCount(user_id);

    res.json({
      success: true,
      data: { count }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching unread count',
      error: error.message
    });
  }
};

// Mark notification as read
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.user;

    const notification = await Notification.findOne({ _id: id, user_id });
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    await notification.markAsRead();

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking notification as read',
      error: error.message
    });
  }
};

// Mark notification as unread
const markAsUnread = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.user;

    const notification = await Notification.findOne({ _id: id, user_id });
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    await notification.markAsUnread();

    res.json({
      success: true,
      message: 'Notification marked as unread'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking notification as unread',
      error: error.message
    });
  }
};

// Mark all notifications as read
const markAllAsRead = async (req, res) => {
  try {
    const { user_id } = req.user;
    await Notification.markAllAsRead(user_id);

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking all notifications as read',
      error: error.message
    });
  }
};

// Handle notification action (for organization invitations)
const handleNotificationAction = async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;
    const { user_id } = req.user;

    const notification = await Notification.findOne({ _id: id, user_id });
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    // Handle organization invitation actions
    if (notification.type === 'organization_invitation' && notification.metadata?.invitation_id) {
      const invitationId = notification.metadata.invitation_id;
      const invitation = await OrganizationInvitation.findById(invitationId);
      
      if (!invitation) {
        return res.status(404).json({
          success: false,
          message: 'Invitation not found'
        });
      }

      if (action === 'accept') {
        // Accept the invitation
        invitation.status = 'accepted';
        invitation.responded_at = new Date();
        await invitation.save();

        // Add user to organization
        const user = await User.findById(user_id);
        if (user) {
          const existingOrg = user.organizations.find(org => 
            org.organization_id.toString() === invitation.organization_id.toString()
          );
          
          if (!existingOrg) {
            user.organizations.push({
              organization_id: invitation.organization_id,
              role: invitation.role,
              joined_at: new Date()
            });
            await user.save();
          }
        }

        // Create success notification
        await notificationUtils.createNotificationIfEnabled({
          user_id,
          type: 'system_announcement',
          title: 'Invitation Accepted',
          message: `You have successfully joined ${invitation.organization_name}`,
          related_entity: { type: 'organization', id: invitation.organization_id },
          metadata: {
            invitation_id: invitation._id,
            organization_id: invitation.organization_id,
            organization_name: invitation.organization_name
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
            message: `You have successfully joined ${invitation.organization_name}`,
            metadata: {
              ...invitation.metadata,
              status: 'accepted',
              processed_at: new Date()
            }
          }
        );

      } else if (action === 'decline') {
        // Decline the invitation
        invitation.status = 'declined';
        invitation.responded_at = new Date();
        await invitation.save();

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
      }

      // Update the original notification instead of deleting it
      await Notification.findByIdAndUpdate(id, {
        type: action === 'accept' ? 'invitation_accepted' : 'invitation_declined',
        title: action === 'accept' ? 'Invitation Accepted' : 'Invitation Declined',
        message: action === 'accept' 
          ? `You have successfully joined ${invitation.organization_name}` 
          : `You have declined the invitation to join ${invitation.organization_name}`,
        metadata: {
          ...invitation.metadata,
          status: action,
          processed_at: new Date()
        }
      });

      res.json({
        success: true,
        message: `Invitation ${action}ed successfully`
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid action for this notification type'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error handling notification action',
      error: error.message
    });
  }
};

// Delete notification
const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.user;

    const notification = await Notification.findOneAndDelete({ _id: id, user_id });
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting notification',
      error: error.message
    });
  }
};

// Create organization invitation notification
const createOrganizationInvitationNotification = async (invitation) => {
  try {
    const organization = await Organization.findById(invitation.organization_id);
    if (!organization) return;

      await notificationUtils.createNotificationIfEnabled({
        user_id: invitation.user_id,
        type: 'organization_invitation',
        title: 'Organization Invitation',
        message: `You have been invited to join ${organization.name} as ${invitation.role}`,
        related_entity: { type: 'organization', id: invitation.organization_id },
        metadata: {
          invitation_id: invitation._id,
          organization_id: invitation.organization_id,
          organization_name: organization.name,
          role: invitation.role
        }
      });
  } catch (error) {
    console.error('Error creating organization invitation notification:', error);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAsUnread,
  markAllAsRead,
  handleNotificationAction,
  deleteNotification,
  createOrganizationInvitationNotification
};
