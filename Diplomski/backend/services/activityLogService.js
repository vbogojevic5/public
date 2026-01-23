const ActivityLog = require('../models/ActivityLog');

/**
 * Activity Log Service
 * Centralized service for logging all user activities
 * No API endpoints - only internal functions called by other backend services
 */
class ActivityLogService {
  
  /**
   * Log user authentication activities
   */
  static async logUserLogin(userId, organizationId) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'login',
        entity_type: 'user',
        entity_id: userId,
        entity_name: 'User Login',
        metadata: {
          login_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging user login:', error);
    }
  }

  static async logUserLogout(userId, organizationId) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'logout',
        entity_type: 'user',
        entity_id: userId,
        entity_name: 'User Logout',
        metadata: {
          logout_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging user logout:', error);
    }
  }

  static async logUserRegister(userId, organizationId) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'register',
        entity_type: 'user',
        entity_id: userId,
        entity_name: 'User Registration',
        metadata: {
          registration_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging user registration:', error);
    }
  }

  static async logProfileUpdate(userId, organizationId, changes) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'profile_updated',
        entity_type: 'user',
        entity_id: userId,
        entity_name: 'User Profile',
        changes: changes,
        metadata: {
          update_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging profile update:', error);
    }
  }

  /**
   * Log organization activities
   */
  static async logOrganizationCreated(userId, organizationId, organizationName) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'organization_created',
        entity_type: 'organization',
        entity_id: organizationId,
        entity_name: organizationName,
        metadata: {
          creation_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging organization creation:', error);
    }
  }

  static async logOrganizationDeleted(userId, organizationId, organizationName) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'organization_deleted',
        entity_type: 'organization',
        entity_id: organizationId,
        entity_name: organizationName,
        metadata: {
          deletion_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging organization deletion:', error);
    }
  }

  static async logOrganizationUpdated(userId, organizationId, organizationName, changes) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'organization_updated',
        entity_type: 'organization',
        entity_id: organizationId,
        entity_name: organizationName,
        changes: changes,
        metadata: {
          update_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging organization update:', error);
    }
  }

  /**
   * Log task activities
   */
  static async logTaskCreated(userId, organizationId, taskId, taskTitle, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'task_created',
        entity_type: 'task',
        entity_id: taskId,
        entity_name: taskTitle,
        metadata: {
          creation_time: new Date(),
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging task creation:', error);
    }
  }

  static async logTaskDeleted(userId, organizationId, taskId, taskTitle, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'task_deleted',
        entity_type: 'task',
        entity_id: taskId,
        entity_name: taskTitle,
        metadata: {
          deletion_time: new Date(),
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging task deletion:', error);
    }
  }

  static async logTaskStatusChanged(userId, organizationId, taskId, taskTitle, oldStatus, newStatus, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'task_status_changed',
        entity_type: 'task',
        entity_id: taskId,
        entity_name: taskTitle,
        changes: {
          status: { from: oldStatus, to: newStatus }
        },
        metadata: {
          change_time: new Date(),
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging task status change:', error);
    }
  }

  static async logTaskAssigned(userId, organizationId, taskId, taskTitle, assigneeId, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'task_assigned',
        entity_type: 'task',
        entity_id: taskId,
        entity_name: taskTitle,
        metadata: {
          assignment_time: new Date(),
          assignee_id: assigneeId,
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging task assignment:', error);
    }
  }

  static async logTaskUnassigned(userId, organizationId, taskId, taskTitle, unassignedUserId, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'task_unassigned',
        entity_type: 'task',
        entity_id: taskId,
        entity_name: taskTitle,
        metadata: {
          unassignment_time: new Date(),
          unassigned_user_id: unassignedUserId,
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging task unassignment:', error);
    }
  }

  static async logTaskPriorityChanged(userId, organizationId, taskId, taskTitle, oldPriority, newPriority, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'task_priority_changed',
        entity_type: 'task',
        entity_id: taskId,
        entity_name: taskTitle,
        changes: {
          priority: { from: oldPriority, to: newPriority }
        },
        metadata: {
          change_time: new Date(),
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging task priority change:', error);
    }
  }

  static async logTaskDueDateChanged(userId, organizationId, taskId, taskTitle, oldDueDate, newDueDate, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'task_due_date_changed',
        entity_type: 'task',
        entity_id: taskId,
        entity_name: taskTitle,
        changes: {
          due_date: { from: oldDueDate, to: newDueDate }
        },
        metadata: {
          change_time: new Date(),
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging task due date change:', error);
    }
  }

  static async logTaskUpdated(userId, organizationId, taskId, taskTitle, changes, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'task_updated',
        entity_type: 'task',
        entity_id: taskId,
        entity_name: taskTitle,
        changes: changes,
        metadata: {
          update_time: new Date(),
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging task update:', error);
    }
  }

  /**
   * Log project activities
   */
  static async logProjectCreated(userId, organizationId, projectId, projectName) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'project_created',
        entity_type: 'project',
        entity_id: projectId,
        entity_name: projectName,
        metadata: {
          creation_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging project creation:', error);
    }
  }

  static async logProjectDeleted(userId, organizationId, projectId, projectName) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'project_deleted',
        entity_type: 'project',
        entity_id: projectId,
        entity_name: projectName,
        metadata: {
          deletion_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging project deletion:', error);
    }
  }

  static async logProjectUpdated(userId, organizationId, projectId, projectName, changes) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'project_updated',
        entity_type: 'project',
        entity_id: projectId,
        entity_name: projectName,
        changes: changes,
        metadata: {
          update_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging project update:', error);
    }
  }

  static async logProjectMemberAdded(userId, organizationId, projectId, projectName, memberId) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'project_member_added',
        entity_type: 'project',
        entity_id: projectId,
        entity_name: projectName,
        metadata: {
          addition_time: new Date(),
          member_id: memberId
        }
      });
    } catch (error) {
      console.error('Error logging project member addition:', error);
    }
  }

  static async logProjectMemberRemoved(userId, organizationId, projectId, projectName, memberId) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'project_member_removed',
        entity_type: 'project',
        entity_id: projectId,
        entity_name: projectName,
        metadata: {
          removal_time: new Date(),
          member_id: memberId
        }
      });
    } catch (error) {
      console.error('Error logging project member removal:', error);
    }
  }

  /**
   * Log team activities
   */
  static async logTeamCreated(userId, organizationId, teamId, teamName) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'team_created',
        entity_type: 'team',
        entity_id: teamId,
        entity_name: teamName,
        metadata: {
          creation_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging team creation:', error);
    }
  }

  static async logTeamDeleted(userId, organizationId, teamId, teamName) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'team_deleted',
        entity_type: 'team',
        entity_id: teamId,
        entity_name: teamName,
        metadata: {
          deletion_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging team deletion:', error);
    }
  }

  static async logTeamUpdated(userId, organizationId, teamId, teamName, changes) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'team_updated',
        entity_type: 'team',
        entity_id: teamId,
        entity_name: teamName,
        changes: changes,
        metadata: {
          update_time: new Date()
        }
      });
    } catch (error) {
      console.error('Error logging team update:', error);
    }
  }

  static async logTeamMemberAdded(userId, organizationId, teamId, teamName, memberId) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'team_member_added',
        entity_type: 'team',
        entity_id: teamId,
        entity_name: teamName,
        metadata: {
          addition_time: new Date(),
          member_id: memberId
        }
      });
    } catch (error) {
      console.error('Error logging team member addition:', error);
    }
  }

  static async logTeamMemberRemoved(userId, organizationId, teamId, teamName, memberId) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'team_member_removed',
        entity_type: 'team',
        entity_id: teamId,
        entity_name: teamName,
        metadata: {
          removal_time: new Date(),
          member_id: memberId
        }
      });
    } catch (error) {
      console.error('Error logging team member removal:', error);
    }
  }

  static async logTeamRoleChanged(userId, organizationId, teamId, teamName, memberId, oldRole, newRole) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'team_role_changed',
        entity_type: 'team',
        entity_id: teamId,
        entity_name: teamName,
        changes: {
          role: { from: oldRole, to: newRole }
        },
        metadata: {
          change_time: new Date(),
          member_id: memberId
        }
      });
    } catch (error) {
      console.error('Error logging team role change:', error);
    }
  }

  /**
   * Log comment activities
   */
  static async logCommentCreated(userId, organizationId, commentId, taskId, taskTitle, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'comment_created',
        entity_type: 'comment',
        entity_id: commentId,
        entity_name: `Comment on ${taskTitle}`,
        metadata: {
          creation_time: new Date(),
          task_id: taskId,
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging comment creation:', error);
    }
  }

  static async logCommentDeleted(userId, organizationId, commentId, taskId, taskTitle, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'comment_deleted',
        entity_type: 'comment',
        entity_id: commentId,
        entity_name: `Comment on ${taskTitle}`,
        metadata: {
          deletion_time: new Date(),
          task_id: taskId,
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging comment deletion:', error);
    }
  }

  static async logCommentUpdated(userId, organizationId, commentId, taskId, taskTitle, changes, projectId = null) {
    try {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id: userId,
        action: 'comment_updated',
        entity_type: 'comment',
        entity_id: commentId,
        entity_name: `Comment on ${taskTitle}`,
        changes: changes,
        metadata: {
          update_time: new Date(),
          task_id: taskId,
          project_id: projectId
        }
      });
    } catch (error) {
      console.error('Error logging comment update:', error);
    }
  }

  /**
   * Utility methods for retrieving activity logs
   */
  static async getActivityFeed(organizationId, options = {}) {
    try {
      return await ActivityLog.getActivityFeed(organizationId, options);
    } catch (error) {
      console.error('Error retrieving activity feed:', error);
      return [];
    }
  }

  static async getEntityActivity(entityType, entityId, limit = 20) {
    try {
      return await ActivityLog.getEntityActivity(entityType, entityId, limit);
    } catch (error) {
      console.error('Error retrieving entity activity:', error);
      return [];
    }
  }

  static async getUserActivity(userId, organizationId, limit = 50) {
    try {
      return await ActivityLog.getUserActivity(userId, organizationId, limit);
    } catch (error) {
      console.error('Error retrieving user activity:', error);
      return [];
    }
  }

  static async getRecentActivity(organizationId, hours = 24, limit = 100) {
    try {
      return await ActivityLog.getRecentActivity(organizationId, hours, limit);
    } catch (error) {
      console.error('Error retrieving recent activity:', error);
      return [];
    }
  }
}

module.exports = ActivityLogService;
