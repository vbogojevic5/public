const mongoose = require('mongoose');

const teamMemberSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    enum: ['member', 'lead'],
    default: 'member'
  },
  joined_at: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  organization_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  manager_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  team_lead_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  members: [teamMemberSchema],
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

// Index for efficient queries
teamSchema.index({ organization_id: 1, is_active: 1 });
teamSchema.index({ manager_id: 1 });
teamSchema.index({ team_lead_id: 1 });

// Virtual for member count
teamSchema.virtual('member_count').get(function() {
  return this.members.length;
});

// Method to add member to team
teamSchema.methods.addMember = function(userId, role = 'member') {
  // Check if user is already a member
  const existingMember = this.members.find(member => 
    member.user_id.toString() === userId.toString()
  );
  
  if (existingMember) {
    throw new Error('User is already a member of this team');
  }
  
  this.members.push({
    user_id: userId,
    role: role,
    joined_at: new Date()
  });
  
  return this.save();
};

// Method to remove member from team
teamSchema.methods.removeMember = function(userId) {
  this.members = this.members.filter(member => 
    member.user_id.toString() !== userId.toString()
  );
  
  // If the removed member was the team lead, clear team_lead_id
  if (this.team_lead_id && this.team_lead_id.toString() === userId.toString()) {
    this.team_lead_id = null;
  }
  
  return this.save();
};

// Method to update member role
teamSchema.methods.updateMemberRole = function(userId, role) {
  const member = this.members.find(member => 
    member.user_id.toString() === userId.toString()
  );
  
  if (!member) {
    throw new Error('User is not a member of this team');
  }
  
  member.role = role;
  
  // If setting as team lead, update team_lead_id
  if (role === 'lead') {
    this.team_lead_id = userId;
  } else if (this.team_lead_id && this.team_lead_id.toString() === userId.toString()) {
    // If removing lead role, clear team_lead_id
    this.team_lead_id = null;
  }
  
  return this.save();
};

// Method to set team lead
teamSchema.methods.setTeamLead = function(userId) {
  // Check if user is a member of the team
  const member = this.members.find(member => 
    member.user_id.toString() === userId.toString()
  );
  
  if (!member) {
    throw new Error('User must be a member of the team to be set as team lead');
  }
  
  // First, demote the current team lead to member (if there is one)
  if (this.team_lead_id) {
    const currentLead = this.members.find(member => 
      member.user_id.toString() === this.team_lead_id.toString()
    );
    if (currentLead) {
      currentLead.role = 'member';
    }
  }
  
  // Then promote the new team lead
  member.role = 'lead';
  this.team_lead_id = userId;
  
  return this.save();
};

// Method to check if user is member of team
teamSchema.methods.isMember = function(userId) {
  return this.members.some(member => 
    member.user_id.toString() === userId.toString()
  );
};

// Method to check if user is team lead
teamSchema.methods.isTeamLead = function(userId) {
  return this.team_lead_id && this.team_lead_id.toString() === userId.toString();
};

// Method to get team lead
teamSchema.methods.getTeamLead = function() {
  return this.members.find(member => 
    member.role === 'lead' && 
    this.team_lead_id && 
    member.user_id.toString() === this.team_lead_id.toString()
  );
};

// Static method to get all teams for an organization
teamSchema.statics.getTeamsForOrganization = function(organizationId, includeInactive = false) {
  const query = { organization_id: organizationId };
  if (!includeInactive) {
    query.is_active = true;
  }
  
  return this.find(query)
    .populate('manager_id', 'first_name last_name username email')
    .populate('team_lead_id', 'first_name last_name username email')
    .populate('members.user_id', 'first_name last_name username email position')
    .sort({ created_at: -1 });
};

// Static method to get teams where user is a member
teamSchema.statics.getTeamsForUser = function(userId, organizationId = null) {
  const query = { 
    'members.user_id': userId,
    is_active: true
  };
  
  if (organizationId) {
    query.organization_id = organizationId;
  }
  
  return this.find(query)
    .populate('manager_id', 'first_name last_name username email')
    .populate('team_lead_id', 'first_name last_name username email')
    .populate('members.user_id', 'first_name last_name username email position')
    .sort({ created_at: -1 });
};

// Static method to get teams managed by user
teamSchema.statics.getTeamsManagedByUser = function(userId, organizationId = null) {
  const query = { 
    manager_id: userId,
    is_active: true
  };
  
  if (organizationId) {
    query.organization_id = organizationId;
  }
  
  return this.find(query)
    .populate('manager_id', 'first_name last_name username email')
    .populate('team_lead_id', 'first_name last_name username email')
    .populate('members.user_id', 'first_name last_name username email position')
    .sort({ created_at: -1 });
};

// Pre-save middleware to update updated_at
teamSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

module.exports = mongoose.model('Team', teamSchema);
