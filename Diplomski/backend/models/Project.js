const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  // Core Fields
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  project_number: {
    type: Number,
    required: false, // Will be set by pre-save middleware
    unique: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000
  },
  client: {
    type: String,
    trim: true,
    maxlength: 200
  },
  organization_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Project Details
  status: {
    type: String,
    enum: ['planning', 'active', 'on-hold', 'completed'],
    default: 'planning',
    index: true
  },
  start_date: {
    type: Date
  },
  end_date: {
    type: Date
  },

  // Note: Assignees are now dynamically calculated from tasks
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
});

// Pre-save middleware to generate project number
projectSchema.pre('save', async function(next) {
  if (this.isNew && !this.project_number) {
    try {
      // Get the last project number
      const lastProject = await this.constructor.findOne(
        { project_number: { $exists: true } },
        {},
        { sort: { project_number: -1 } }
      );
      
      this.project_number = lastProject ? lastProject.project_number + 1 : 1;
      console.log(`Generated project number ${this.project_number} for project "${this.name}"`);
    } catch (error) {
      console.error('Error generating project number:', error);
      next(error);
      return;
    }
  }
  next();
});

// Pre-save middleware to update updated_at
projectSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Indexes
projectSchema.index({ organization_id: 1, status: 1 });
projectSchema.index({ created_by: 1 });

// Virtual for task count
projectSchema.virtual('task_count', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'project_id',
  count: true
});

// Virtual for completed task count
projectSchema.virtual('completed_task_count', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'project_id',
  count: true,
  match: { status: 'done' }
});

// Note: assignee methods removed - assignees now come from tasks
projectSchema.methods.canUserAccess = function(userId, userType, userOrganizations) {
  // System admin can access everything
  if (userType === 'system_admin') return true;
  
  // Project creator can access
  if (this.created_by.equals(userId)) return true;
  
  // Check if user is in the same organization
  const userOrgIds = userOrganizations.map(org => org.organization_id.toString());
  if (userOrgIds.includes(this.organization_id.toString())) {
    // Organization projects accessible to organization members
    return true;
  }
  
  return false;
};

module.exports = mongoose.model('Project', projectSchema);
