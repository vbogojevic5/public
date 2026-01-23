const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  organization_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      // User actions
      'login', 'logout', 'register', 'profile_updated',
      // Organization actions
      'organization_created', 'organization_deleted', 'organization_updated', 'organization_member_added', 'organization_member_removed',
      // Task actions
      'task_created', 'task_deleted', 'task_status_changed', 'task_assigned', 'task_unassigned',
      'task_priority_changed', 'task_due_date_changed', 'task_updated',
      // Project actions
      'project_created', 'project_deleted', 'project_updated', 'project_member_added', 'project_member_removed',
      // Team actions
      'team_created', 'team_deleted', 'team_updated', 'team_member_added', 'team_member_removed', 'team_role_changed',
      // Comment actions
      'comment_created', 'comment_deleted', 'comment_updated'
    ]
  },
  entity_type: {
    type: String,
    required: true,
    enum: ['user', 'organization', 'task', 'project', 'team', 'comment']
  },
  entity_id: {
    type: mongoose.Schema.Types.ObjectId,
    required: false
  },
  entity_name: {
    type: String,
    trim: true,
    maxlength: 200
  },
  changes: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  created_at: {
    type: Date,
    default: Date.now
  }
});

// Indexes
activityLogSchema.index({ organization_id: 1, created_at: -1 });
activityLogSchema.index({ entity_type: 1, entity_id: 1, created_at: -1 });
activityLogSchema.index({ user_id: 1, created_at: -1 });
activityLogSchema.index({ action: 1, created_at: -1 });

// TTL Index - Auto-delete logs older than 1 year
activityLogSchema.index({ created_at: 1 }, { expireAfterSeconds: 31536000 }); // 1 year

// Pre-save middleware
activityLogSchema.pre('save', function(next) {
  // No updated_at field needed
  next();
});

// Static methods
activityLogSchema.statics.logActivity = function(data) {
  const {
    organization_id,
    user_id,
    action,
    entity_type,
    entity_id,
    entity_name,
    changes = {},
    metadata = {}
  } = data;

  return this.create({
    organization_id,
    user_id,
    action,
    entity_type,
    entity_id,
    entity_name,
    changes,
    metadata
  });
};

activityLogSchema.statics.getActivityFeed = function(organizationId, options = {}) {
  const {
    limit = 50,
    offset = 0,
    entity_type,
    entity_id,
    user_id,
    action,
    start_date,
    end_date
  } = options;

  const query = { organization_id };

  if (entity_type) query.entity_type = entity_type;
  if (entity_id) query.entity_id = entity_id;
  if (user_id) query.user_id = user_id;
  if (action) query.action = action;

  if (start_date || end_date) {
    query.created_at = {};
    if (start_date) query.created_at.$gte = new Date(start_date);
    if (end_date) query.created_at.$lte = new Date(end_date);
  }

  return this.find(query)
    .populate('user_id', 'first_name last_name username email')
    .sort({ created_at: -1 })
    .limit(limit)
    .skip(offset);
};

activityLogSchema.statics.getEntityActivity = function(entity_type, entity_id, limit = 20) {
  return this.find({ entity_type, entity_id })
    .populate('user_id', 'first_name last_name username email')
    .sort({ created_at: -1 })
    .limit(limit);
};

activityLogSchema.statics.getUserActivity = function(user_id, organization_id, limit = 50) {
  return this.find({ user_id, organization_id })
    .populate('user_id', 'first_name last_name username email')
    .sort({ created_at: -1 })
    .limit(limit);
};

activityLogSchema.statics.getRecentActivity = function(organization_id, hours = 24, limit = 100) {
  const startDate = new Date(Date.now() - hours * 60 * 60 * 1000);
  
  return this.find({
    organization_id,
    created_at: { $gte: startDate }
  })
    .populate('user_id', 'first_name last_name username email')
    .sort({ created_at: -1 })
    .limit(limit);
};

// Instance methods
activityLogSchema.methods.getFormattedMessage = function() {
  const user = this.user_id;
  const userName = user ? `${user.first_name} ${user.last_name}` : 'Unknown User';
  
  const actionMessages = {
    // User actions
    login: 'logged in',
    logout: 'logged out',
    register: 'registered',
    profile_updated: 'updated profile',
    
    // Organization actions
    organization_created: 'created organization',
    organization_deleted: 'deleted organization',
    organization_updated: 'updated organization',
    organization_member_added: 'added member to organization',
    organization_member_removed: 'removed member from organization',
    
    // Task actions
    task_created: 'created task',
    task_deleted: 'deleted task',
    task_status_changed: 'changed status of task',
    task_assigned: 'assigned task',
    task_unassigned: 'unassigned task',
    task_priority_changed: 'changed priority of task',
    task_due_date_changed: 'changed due date of task',
    task_updated: 'updated task',
    
    // Project actions
    project_created: 'created project',
    project_deleted: 'deleted project',
    project_updated: 'updated project',
    project_member_added: 'added member to project',
    project_member_removed: 'removed member from project',
    
    // Team actions
    team_created: 'created team',
    team_deleted: 'deleted team',
    team_updated: 'updated team',
    team_member_added: 'added member to team',
    team_member_removed: 'removed member from team',
    team_role_changed: 'changed role in team',
    
    // Comment actions
    comment_created: 'created comment',
    comment_deleted: 'deleted comment',
    comment_updated: 'updated comment'
  };

  const action = actionMessages[this.action] || this.action;
  const entity = this.entity_name || `${this.entity_type} #${this.entity_id}`;
  
  return `${userName} ${action} ${entity}`;
};

activityLogSchema.methods.getChangesSummary = function() {
  if (!this.changes || Object.keys(this.changes).length === 0) {
    return null;
  }

  const changes = [];
  for (const [field, change] of Object.entries(this.changes)) {
    if (change.from !== undefined && change.to !== undefined) {
      changes.push(`${field}: ${change.from} → ${change.to}`);
    } else if (change.to !== undefined) {
      changes.push(`${field}: ${change.to}`);
    }
  }
  
  return changes.join(', ');
};

module.exports = mongoose.model('ActivityLog', activityLogSchema, 'activity_logs');
