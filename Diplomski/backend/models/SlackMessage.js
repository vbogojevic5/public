const mongoose = require('mongoose');

const slackMessageSchema = new mongoose.Schema({
  organization_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  task_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true,
    index: true
  },
  channel: {
    type: String,
    required: true,
    trim: true
  },
  timestamp: {
    type: String,
    required: true,
    trim: true
  },
  message_type: {
    type: String,
    enum: ['task_created', 'task_updated', 'task_assigned', 'task_completed', 'task_deleted', 'comment_added'],
    required: true
  },
  slack_team_id: {
    type: String,
    required: true,
    trim: true
  },
  is_active: {
    type: Boolean,
    default: true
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
slackMessageSchema.index({ organization_id: 1, task_id: 1 });
slackMessageSchema.index({ channel: 1, timestamp: 1 });
slackMessageSchema.index({ slack_team_id: 1 });

slackMessageSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

slackMessageSchema.statics.createSlackMessage = function(data) {
  return this.create({
    organization_id: data.organization_id,
    task_id: data.task_id,
    channel: data.channel,
    timestamp: data.timestamp,
    message_type: data.message_type,
    slack_team_id: data.slack_team_id
  });
};

slackMessageSchema.statics.getByTaskId = function(taskId) {
  return this.findOne({ task_id: taskId, is_active: true });
};

slackMessageSchema.statics.getByOrganizationId = function(organizationId) {
  return this.find({ organization_id: organizationId, is_active: true });
};

slackMessageSchema.statics.deactivateByTaskId = function(taskId) {
  return this.updateMany(
    { task_id: taskId, is_active: true },
    { is_active: false }
  );
};

slackMessageSchema.methods.deactivate = function() {
  this.is_active = false;
  return this.save();
};

module.exports = mongoose.model('SlackMessage', slackMessageSchema, 'slack_messages');