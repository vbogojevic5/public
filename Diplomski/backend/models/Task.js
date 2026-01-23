const mongoose = require('mongoose');

const timeEntrySchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  hours: {
    type: Number,
    required: true,
    min: 0
  },
  description: {
    type: String,
    maxlength: 500,
    trim: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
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

// Attachments feature removed per requirements

const commentSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    required: true,
    maxlength: 3000,
    trim: true
  },
  is_edited: {
    type: Boolean,
    default: false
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

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    required: true
  },
  changed_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  comment: {
    type: String,
    maxlength: 500,
    trim: true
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

const assigneeProgressSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed'],
    default: 'pending',
    required: true
  },
  completed_at: {
    type: Date
  }
}, { _id: false });

const taskSchema = new mongoose.Schema({
  // Core Fields
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 300
  },
  description: {
    type: String,
    trim: true,
    maxlength: 5000
  },
  task_number: {
    type: Number,
    required: false
  },
  display_number: {
    type: String,
    required: false,
    trim: true
  },

  // Associations
  project_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: false,
    index: true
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
  assigned_to: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  }],
  assignee_progress: [assigneeProgressSchema],
  // reporter removed

  // Task Classification
  type: {
    type: String,
    default: 'task'
  },
  status: {
    type: String,
    enum: ['todo', 'in-progress', 'review', 'done', 'blocked'],
    default: 'todo',
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
    index: true
  },
  // labels removed
  category: {
    type: String,
    trim: true,
    maxlength: 100
  },

  // Dates & Time Tracking
  due_date: {
    type: Date,
    index: true
  },
  start_date: {
    type: Date
  },
  completed_at: {
    type: Date
  },
  estimated_hours: {
    type: Number,
    min: 0
  },
  remaining_hours: {
    type: Number,
    min: 0
  },
  time_entries: [timeEntrySchema],

  // Relationships
  parent_task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  },

  // attachments removed

  // Comments
  comments: [commentSchema],

  // last_activity_at removed
  status_history: [statusHistorySchema],

  // Metadata
  position: {
    type: Number,
    default: 0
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
taskSchema.index({ project_id: 1, status: 1 });
taskSchema.index({ project_id: 1, task_number: 1 });
taskSchema.index({ assigned_to: 1, status: 1, due_date: 1 });
taskSchema.index({ organization_id: 1 });

// Pre-save middleware to generate task number
taskSchema.pre('save', async function(next) {
  if (this.isNew) {
    try {
      let projectNumber = 0; // Default for general tasks

      if (this.project_id) {
        // Get the project to get project number
        const Project = mongoose.model('Project');
        const project = await Project.findById(this.project_id);
        
        if (!project) {
          throw new Error('Project not found');
        }
        
        // Use project_number if it exists, otherwise use a fallback
        projectNumber = project.project_number || 0;
        
        // If project doesn't have a project_number, log a warning
        if (!project.project_number) {
          console.warn(`Project "${project.name}" (${project._id}) doesn't have a project_number. Using fallback value 0.`);
        }
      }

      // Generate task number (auto-increment per project or general tasks)
      const query = this.project_id ? { project_id: this.project_id } : { project_id: { $exists: false } };
      
      const lastTask = await this.constructor.findOne(
        query,
        {},
        { sort: { task_number: -1 } }
      );
      
      this.task_number = lastTask ? lastTask.task_number + 1 : 1;
      
      // Generate display number in X.Y format
      this.display_number = `${projectNumber}.${this.task_number}`;
    } catch (error) {
      next(error);
    }
  }
  next();
});

// Pre-save middleware to initialize assignee progress
taskSchema.pre('save', function(next) {
  if (this.isNew && this.assigned_to.length > 0) {
    // Initialize assignee progress for all assigned users
    this.assignee_progress = this.assigned_to.map(userId => ({
      user_id: userId,
      status: 'pending'
    }));
  }
  next();
});

// Pre-save middleware to track status changes
taskSchema.pre('save', function(next) {
  if (this.isModified('status') && !this.isNew) {
    this.status_history.push({
      status: this.status,
      changed_by: this.assigned_to[0] || this.created_by,
      comment: `Status changed to ${this.status}`
    });
    
    this.last_activity_at = new Date();
    
    // Set completed_at when status becomes 'done'
    if (this.status === 'done' && !this.completed_at) {
      this.completed_at = new Date();
    }
  }
  next();
});

// Pre-save middleware to update updated_at
taskSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Virtual for total time tracked
taskSchema.virtual('total_time_tracked').get(function() {
  return this.time_entries.reduce((total, entry) => total + entry.hours, 0);
});

// Virtual for time remaining
taskSchema.virtual('time_remaining').get(function() {
  if (this.estimated_hours && this.remaining_hours !== undefined) {
    return this.remaining_hours;
  }
  if (this.estimated_hours) {
    return Math.max(0, this.estimated_hours - this.total_time_tracked);
  }
  return null;
});

// Virtual for completion percentage
taskSchema.virtual('completion_percentage').get(function() {
  if (this.assigned_to.length === 0) return 0;
  
  const completedCount = this.assignee_progress.filter(progress => 
    progress.status === 'completed'
  ).length;
  
  return Math.round((completedCount / this.assigned_to.length) * 100);
});

// Methods
taskSchema.methods.addTimeEntry = function(userId, hours, description) {
  this.time_entries.push({
    user_id: userId,
    hours: hours,
    description: description,
    date: new Date()
  });
  
  // Update remaining hours if estimated hours exist
  if (this.estimated_hours) {
    this.remaining_hours = Math.max(0, this.estimated_hours - this.total_time_tracked);
  }
  
  this.last_activity_at = new Date();
  return this.save();
};

taskSchema.methods.addComment = function(userId, text) {
  this.comments.push({
    user_id: userId,
    text: text
  });
  this.last_activity_at = new Date();
  return this.save();
};

// Update comment
taskSchema.methods.updateComment = function(commentId, text) {
  const comment = this.comments.id(commentId);
  if (!comment) {
    throw new Error('Comment not found');
  }
  
  comment.text = text;
  comment.is_edited = true;
  comment.updated_at = new Date();
  this.updated_at = new Date();
  
  return this.save();
};

// Delete comment
taskSchema.methods.deleteComment = function(commentId) {
  const comment = this.comments.id(commentId);
  if (!comment) {
    throw new Error('Comment not found');
  }
  
  this.comments.pull(commentId);
  this.updated_at = new Date();
  
  return this.save();
};


taskSchema.methods.addAssignee = function(userId) {
  if (!this.assigned_to.includes(userId)) {
    this.assigned_to.push(userId);
    this.assignee_progress.push({
      user_id: userId,
      status: 'pending'
    });
  }
  return this.save();
};

taskSchema.methods.removeAssignee = function(userId) {
  this.assigned_to = this.assigned_to.filter(id => !id.equals(userId));
  this.assignee_progress = this.assignee_progress.filter(progress => 
    !progress.user_id.equals(userId)
  );
  return this.save();
};

taskSchema.methods.updateAssigneeProgress = function(userId, status) {
  const progress = this.assignee_progress.find(p => p.user_id.equals(userId));
  if (progress) {
    progress.status = status;
    if (status === 'completed') {
      progress.completed_at = new Date();
    }
    
    // Update overall task status based on assignee progress
    this.updateOverallStatus();
  }
  return this.save();
};

taskSchema.methods.updateOverallStatus = function() {
  if (this.assigned_to.length === 0) return;
  
  const completedCount = this.assignee_progress.filter(p => p.status === 'completed').length;
  const inProgressCount = this.assignee_progress.filter(p => p.status === 'in_progress').length;
  
  if (completedCount === this.assigned_to.length) {
    this.status = 'done';
    this.completed_at = new Date();
  } else if (inProgressCount > 0) {
    this.status = 'in-progress';
  } else {
    this.status = 'todo';
  }
};

taskSchema.methods.canUserAccess = function(userId, userType, userOrganizations) {
  // System admin can access everything
  if (userType === 'system_admin') return true;
  
  // Task creator can access
  if (this.created_by.equals(userId)) return true;
  
  // Task assignees can access
  if (this.assigned_to.some(id => id.equals(userId))) return true;
  
  // Check if user is in the same organization
  const userOrgIds = userOrganizations.map(org => org.organization_id.toString());
  if (userOrgIds.includes(this.organization_id.toString())) {
    return true;
  }
  
  return false;
};

module.exports = mongoose.model('Task', taskSchema);
