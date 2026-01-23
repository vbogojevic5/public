const User = require('../models/User');

/**
 * Check if a user has enabled notifications for a specific type
 * @param {string} userId - The user ID to check
 * @param {string} notificationType - The notification type to check
 * @returns {Promise<boolean>} - True if the user has enabled this notification type
 */
async function isNotificationEnabled(userId, notificationType) {
  try {
    const user = await User.findById(userId).select('settings.notifications');
    
    if (!user || !user.settings || !user.settings.notifications) {
      // If user doesn't exist or has no notification settings, use defaults
      return getDefaultNotificationSetting(notificationType);
    }
    
    const notificationSettings = user.settings.notifications;
    
    // Check if the specific notification type is enabled
    if (notificationSettings[notificationType] !== undefined) {
      return notificationSettings[notificationType];
    }
    
    // If not found, return default setting
    return getDefaultNotificationSetting(notificationType);
  } catch (error) {
    console.error('Error checking notification preferences:', error);
    // On error, return default setting
    return getDefaultNotificationSetting(notificationType);
  }
}

/**
 * Get default notification setting for a notification type
 * @param {string} notificationType - The notification type
 * @returns {boolean} - Default setting for this notification type
 */
function getDefaultNotificationSetting(notificationType) {
  const defaults = {
    email_notifications: true,
    task_assigned: true,
    task_completed: true,
    task_overdue: true,
    task_due_soon: true,
    priority_change: false,
    due_date_change: true,
    member_added: true,
    member_removed: true,
    role_changed: true,
    organization_invitation: true,
    invitation_accepted: true,
    invitation_declined: true,
    comment_mention: true,
    comment_added: false,
    system_announcement: true,
    maintenance_notice: true
  };
  
  return defaults[notificationType] !== undefined ? defaults[notificationType] : true;
}

/**
 * Filter users based on their notification preferences
 * @param {Array} userIds - Array of user IDs to filter
 * @param {string} notificationType - The notification type to check
 * @returns {Promise<Array>} - Array of user IDs who have enabled this notification type
 */
async function filterUsersByNotificationPreference(userIds, notificationType) {
  try {
    const enabledUserIds = [];
    
    for (const userId of userIds) {
      const isEnabled = await isNotificationEnabled(userId, notificationType);
      if (isEnabled) {
        enabledUserIds.push(userId);
      }
    }
    
    return enabledUserIds;
  } catch (error) {
    console.error('Error filtering users by notification preference:', error);
    // On error, return all user IDs (fail open)
    return userIds;
  }
}

/**
 * Create notification only if user has enabled this notification type
 * @param {Object} notificationData - The notification data
 * @returns {Promise<Object|null>} - The created notification or null if disabled
 */
async function createNotificationIfEnabled(notificationData) {
  const { user_id, type } = notificationData;
  
  const isEnabled = await isNotificationEnabled(user_id, type);
  
  if (!isEnabled) {
    console.log(`Notification ${type} disabled for user ${user_id}`);
    return null;
  }
  
  const Notification = require('../models/Notification');
  return await Notification.createNotification(notificationData);
}

/**
 * Create bulk notifications only for users who have enabled this notification type
 * @param {Array} notificationsData - Array of notification data objects
 * @returns {Promise<Array>} - Array of created notifications
 */
async function createBulkNotificationsIfEnabled(notificationsData) {
  if (!notificationsData || notificationsData.length === 0) {
    return [];
  }
  
  const enabledNotifications = [];
  
  for (const notificationData of notificationsData) {
    const notification = await createNotificationIfEnabled(notificationData);
    if (notification) {
      enabledNotifications.push(notification);
    }
  }
  
  return enabledNotifications;
}

module.exports = {
  isNotificationEnabled,
  getDefaultNotificationSetting,
  filterUsersByNotificationPreference,
  createNotificationIfEnabled,
  createBulkNotificationsIfEnabled
};
