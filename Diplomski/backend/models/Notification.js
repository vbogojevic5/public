const mongoose = require('mongoose');

const relatedEntitySchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['task', 'project', 'comment', 'user', 'organization'],
    required: true
  },
  id: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  }
}, { _id: false });

const notificationSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    required: true,
    enum: [
      'task_assigned', 'task_completed', 'task_overdue', 'task_due_soon',
      'comment_mention', 'comment_added', 'priority_change', 'due_date_change',
      'member_added', 'member_removed', 'role_changed',
      'organization_invitation', 'invitation_accepted', 'invitation_declined'
    ]
  },
  title: {
    type: String,
    required: true,
    maxlength: 200,
    trim: true
  },
  message: {
    type: String,
    required: true,
    maxlength: 500,
    trim: true
  },
  related_entity: {
    type: relatedEntitySchema
  },
  action_url: {
    type: String,
    trim: true,
    maxlength: 500
  },
  is_read: {
    type: Boolean,
    default: false,
    index: true
  },
  read_at: {
    type: Date
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
});

// Indexes
notificationSchema.index({ user_id: 1, is_read: 1, created_at: -1 });
notificationSchema.index({ user_id: 1, type: 1, created_at: -1 });
notificationSchema.index({ type: 1, created_at: -1 });

// TTL Index - Auto-delete notifications older than 90 days
notificationSchema.index({ created_at: 1 }, { expireAfterSeconds: 7776000 }); // 90 days

// Pre-save middleware to update updated_at
notificationSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Pre-save middleware to set action_url based on type and related_entity
notificationSchema.pre('save', function(next) {
  if (this.isNew && this.related_entity && !this.action_url) {
    this.action_url = this.generateActionUrl();
  }
  next();
});

// Methods
notificationSchema.methods.generateActionUrl = function() {
  if (!this.related_entity) return null;
  
  const { type, id } = this.related_entity;
  
  switch (type) {
    case 'task':
      return `/task/${id}`;
    case 'project':
      return `/projects/${id}`;
    case 'comment':
      // Comments are usually part of tasks or projects
      return `/task/${id}`; // This would need to be more specific in real implementation
    case 'user':
      return `/users/${id}`;
    case 'organization':
      return `/dashboard`; // Organization notifications typically lead to dashboard
    default:
      return null;
  }
};

notificationSchema.methods.markAsRead = function() {
  if (!this.is_read) {
    this.is_read = true;
    this.read_at = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

notificationSchema.methods.markAsUnread = function() {
  if (this.is_read) {
    this.is_read = false;
    this.read_at = undefined;
    return this.save();
  }
  return Promise.resolve(this);
};

// Static methods
notificationSchema.statics.createNotification = function(data) {
  const {
    user_id,
    type,
    title,
    message,
    related_entity,
    action_url,
    metadata = {}
  } = data;

  return this.create({
    user_id,
    type,
    title,
    message,
    related_entity,
    action_url,
    metadata
  });
};

notificationSchema.statics.getUserNotifications = function(user_id, options = {}) {
  const {
    limit = 50,
    offset = 0,
    unread_only = false,
    type,
    priority
  } = options;

  const query = { user_id };
  
  if (unread_only) query.is_read = false;
  if (type) query.type = type;
  if (priority) query.priority = priority;

  return this.find(query)
    .populate('user_id', 'first_name last_name username email')
    .sort({ created_at: -1 })
    .limit(limit)
    .skip(offset);
};

notificationSchema.statics.getUnreadCount = function(user_id) {
  return this.countDocuments({ user_id, is_read: false });
};

notificationSchema.statics.markAllAsRead = function(user_id) {
  return this.updateMany(
    { user_id, is_read: false },
    { 
      is_read: true, 
      read_at: new Date() 
    }
  );
};

notificationSchema.statics.markAllAsUnread = function(user_id) {
  return this.updateMany(
    { user_id, is_read: true },
    { 
      is_read: false, 
      read_at: null 
    }
  );
};

notificationSchema.statics.deleteOldNotifications = function(daysOld = 90) {
  const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
  return this.deleteMany({ created_at: { $lt: cutoffDate } });
};

notificationSchema.statics.bulkCreate = function(notifications) {
  return this.insertMany(notifications);
};

// Notification factory methods for common scenarios
notificationSchema.statics.createTaskAssignedNotification = function(task, assignee) {
  return this.createNotification({
    user_id: assignee._id,
    type: 'task_assigned',
    title: 'New Task Assigned',
    message: `You have been assigned to task: ${task.title}`,
    related_entity: { type: 'task', id: task._id },
    metadata: {
      task_id: task._id,
      project_id: task.project_id,
      assigner_id: task.created_by
    }
  });
};

notificationSchema.statics.createTaskCompletedNotification = function(task, completedBy) {
  return this.createNotification({
    user_id: task.created_by,
    type: 'task_completed',
    title: 'Task Completed',
    message: `Task "${task.title}" has been completed`,
    related_entity: { type: 'task', id: task._id },
    metadata: {
      task_id: task._id,
      project_id: task.project_id,
      completed_by: completedBy._id
    }
  });
};

notificationSchema.statics.createCommentMentionNotification = function(comment, mentionedUser, task) {
  return this.createNotification({
    user_id: mentionedUser._id,
    type: 'comment_mention',
    title: 'You were mentioned in a comment',
    message: `You were mentioned in a comment on task: ${task.title}`,
    related_entity: { type: 'comment', id: comment._id },
    metadata: {
      task_id: task._id,
      project_id: task.project_id,
      comment_id: comment._id,
      mentioned_by: comment.user_id
    }
  });
};

// Factory methods for new notification types
notificationSchema.statics.createTaskOverdueNotification = function(task, assignee) {
  return this.createNotification({
    user_id: assignee._id,
    type: 'task_overdue',
    title: 'Task Overdue',
    message: `Task "${task.title}" is overdue`,
    related_entity: { type: 'task', id: task._id },
    metadata: {
      task_id: task._id,
      project_id: task.project_id,
      due_date: task.due_date,
      overdue_days: Math.floor((new Date() - new Date(task.due_date)) / (1000 * 60 * 60 * 24))
    }
  });
};

notificationSchema.statics.createTaskDueSoonNotification = function(task, assignee) {
  return this.createNotification({
    user_id: assignee._id,
    type: 'task_due_soon',
    title: 'Task Due Soon',
    message: `Task "${task.title}" is due soon`,
    related_entity: { type: 'task', id: task._id },
    metadata: {
      task_id: task._id,
      project_id: task.project_id,
      due_date: task.due_date,
      days_until_due: Math.ceil((new Date(task.due_date) - new Date()) / (1000 * 60 * 60 * 24))
    }
  });
};

notificationSchema.statics.createPriorityChangeNotification = function(task, oldPriority, newPriority, assignee) {
  return this.createNotification({
    user_id: assignee._id,
    type: 'priority_change',
    title: 'Task Priority Changed',
    message: `Task "${task.title}" priority changed from ${oldPriority} to ${newPriority}`,
    related_entity: { type: 'task', id: task._id },
    metadata: {
      task_id: task._id,
      project_id: task.project_id,
      old_priority: oldPriority,
      new_priority: newPriority,
      changed_by: task.updated_by
    }
  });
};

notificationSchema.statics.createDueDateChangeNotification = function(task, oldDueDate, newDueDate, assignee) {
  return this.createNotification({
    user_id: assignee._id,
    type: 'due_date_change',
    title: 'Task Due Date Changed',
    message: `Task "${task.title}" due date has been updated`,
    related_entity: { type: 'task', id: task._id },
    metadata: {
      task_id: task._id,
      project_id: task.project_id,
      old_due_date: oldDueDate,
      new_due_date: newDueDate,
      changed_by: task.updated_by
    }
  });
};

notificationSchema.statics.createCommentAddedNotification = function(comment, task, assignees) {
  const notifications = assignees.map(assignee => ({
    user_id: assignee._id,
    type: 'comment_added',
    title: 'New Comment Added',
    message: `A new comment was added to task: ${task.title}`,
    related_entity: { type: 'comment', id: comment._id },
    metadata: {
      task_id: task._id,
      project_id: task.project_id,
      comment_id: comment._id,
      comment_author: comment.user_id
    }
  }));
  return this.bulkCreate(notifications);
};

notificationSchema.statics.createMemberRemovedNotification = function(entityType, entityId, entityName, removedUser) {
  return this.createNotification({
    user_id: removedUser._id,
    type: 'member_removed',
    title: 'Removed from ' + entityType.charAt(0).toUpperCase() + entityType.slice(1),
    message: `You have been removed from ${entityType}: ${entityName}`,
    related_entity: { type: entityType, id: entityId },
    metadata: {
      entity_type: entityType,
      entity_id: entityId,
      entity_name: entityName,
      removed_by: removedUser.removed_by
    }
  });
};

notificationSchema.statics.createRoleChangedNotification = function(entityType, entityId, entityName, user, oldRole, newRole) {
  return this.createNotification({
    user_id: user._id,
    type: 'role_changed',
    title: 'Role Changed',
    message: `Your role in ${entityType} "${entityName}" has been changed from ${oldRole} to ${newRole}`,
    related_entity: { type: entityType, id: entityId },
    metadata: {
      entity_type: entityType,
      entity_id: entityId,
      entity_name: entityName,
      old_role: oldRole,
      new_role: newRole,
      changed_by: user.changed_by
    }
  });
};

module.exports = mongoose.model('Notification', notificationSchema);
