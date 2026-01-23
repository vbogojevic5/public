const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const organizationMembershipSchema = new mongoose.Schema({
  organization_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  role: {
    type: String,
    enum: ['owner', 'manager', 'employee'],
    required: true
  },
  is_team_manager: {
    type: Boolean,
    default: false
  },
  joined_at: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const userSettingsSchema = new mongoose.Schema({
  active_organization_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization'
  },
  theme: {
    type: String,
    enum: ['light', 'dark'],
    default: 'light'
  },
  notifications: {
    email_notifications: {
      type: Boolean,
      default: true
    },
    task_assigned: {
      type: Boolean,
      default: true
    },
    task_completed: {
      type: Boolean,
      default: true
    },
    task_overdue: {
      type: Boolean,
      default: true
    },
    task_due_soon: {
      type: Boolean,
      default: true
    },
    priority_change: {
      type: Boolean,
      default: false
    },
    due_date_change: {
      type: Boolean,
      default: true
    },
    member_added: {
      type: Boolean,
      default: true
    },
    member_removed: {
      type: Boolean,
      default: true
    },
    role_changed: {
      type: Boolean,
      default: true
    },
    organization_invitation: {
      type: Boolean,
      default: true
    },
    invitation_accepted: {
      type: Boolean,
      default: true
    },
    invitation_declined: {
      type: Boolean,
      default: true
    },
    comment_mention: {
      type: Boolean,
      default: true
    },
    comment_added: {
      type: Boolean,
      default: false
    },
    system_announcement: {
      type: Boolean,
      default: true
    },
    maintenance_notice: {
      type: Boolean,
      default: true
    }
  },
  last_accessed_organizations: [{
    organization_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization'
    },
    last_accessed_at: {
      type: Date,
      default: Date.now
    }
  }]
}, { _id: false });

const userSchema = new mongoose.Schema({
  first_name: {
    type: String,
    required: false,
    trim: true,
    maxlength: 50
  },
  last_name: {
    type: String,
    required: false,
    trim: true,
    maxlength: 50
  },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  type: {
    type: String,
    enum: ['system_admin', 'user'],
    required: true,
    default: 'user'
  },
  organizations: [organizationMembershipSchema],
  settings: {
    type: userSettingsSchema,
    default: () => ({})
  },
  date_of_birth: {
    type: Date,
    required: false
  },
  start_date: {
    type: Date,
    required: true,
    default: Date.now
  },
  phone_number: {
    type: String,
    trim: true,
    maxlength: 20
  },
  department: {
    type: String,
    trim: true,
    maxlength: 100
  },
  position: {
    type: String,
    trim: true,
    maxlength: 100
  },
  gender: {
    type: String,
    enum: ['male', 'female'],
    required: false
  },
  is_active: {
    type: Boolean,
    default: true
  },
  last_login: {
    type: Date
  },
  slack_user_id: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  avatar_url: {
    type: String,
    trim: true
  },
  tokens: [{
    token: {
      type: String,
      required: true
    }
  }],
  canvases: [{
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },
    blocks: [{
      type: mongoose.Schema.Types.Mixed,
      required: true
    }],
    connections: [{
      type: mongoose.Schema.Types.Mixed,
      required: true
    }],
    canvasOffset: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 }
    },
    scale: {
      type: Number,
      default: 1
    },
    created_at: {
      type: Date,
      default: () => new Date()
    },
    updated_at: {
      type: Date,
      default: () => new Date()
    }
  }],
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving - TEMPORARILY DISABLED FOR TESTING
// userSchema.pre('save', async function(next) {
//   if (!this.isModified('password')) return next();
//   
//   try {
//     const salt = await bcrypt.genSalt(10);
//     this.password = await bcrypt.hash(this.password, salt);
//     next();
//   } catch (error) {
//     next(error);
//   }
// });

// Pre-save middleware to update updated_at
userSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Compare password method - TEMPORARILY DISABLED FOR TESTING
userSchema.methods.comparePassword = async function(candidatePassword) {
  // return await bcrypt.compare(candidatePassword, this.password);
  return candidatePassword === this.password; // Simple string comparison for testing
};

// Generate JWT token
userSchema.methods.generateAuthToken = async function() {
  const jwt = require('jsonwebtoken');
  const token = jwt.sign(
    { 
      user_id: this._id,
      username: this.username,
      email: this.email,
      type: this.type,
      active_organization_id: this.settings?.active_organization_id
    },
    process.env.JWT_SECRET || 'fallback_secret_key',
    { expiresIn: '7d' }
  );
  
  this.tokens = this.tokens.concat({ token });
  await this.save();
  
  return token;
};

// Organization management methods
userSchema.methods.addToOrganization = async function(organizationId, role = 'employee', isTeamManager = false) {
  const existingMembership = this.organizations.find(org => 
    org.organization_id.toString() === organizationId.toString()
  );
  
  if (existingMembership) {
    throw new Error('User is already a member of this organization');
  }
  
  this.organizations.push({
    organization_id: organizationId,
    role: role,
    is_team_manager: isTeamManager,
    joined_at: new Date()
  });
  
  await this.save();
  
  // Update organization member count
  const Organization = require('./Organization');
  await Organization.incrementMemberCount(organizationId);
  
  return this;
};

userSchema.methods.removeFromOrganization = async function(organizationId) {
  this.organizations = this.organizations.filter(org => 
    org.organization_id.toString() !== organizationId.toString()
  );
  
  // If this was the active organization, clear it
  if (this.settings?.active_organization_id?.toString() === organizationId.toString()) {
    this.settings.active_organization_id = null;
  }
  
  await this.save();
  
  // Decrement organization member count
  const Organization = require('./Organization');
  await Organization.decrementMemberCount(organizationId);
  
  return this;
};

userSchema.methods.updateOrganizationRole = function(organizationId, role, isTeamManager) {
  const membership = this.organizations.find(org => 
    org.organization_id.toString() === organizationId.toString()
  );
  
  if (!membership) {
    throw new Error('User is not a member of this organization');
  }
  
  membership.role = role;
  membership.is_team_manager = isTeamManager;
  
  return this.save();
};

userSchema.methods.getOrganizationRole = function(organizationId) {
  const membership = this.organizations.find(org => 
    org.organization_id.toString() === organizationId.toString()
  );
  
  return membership ? {
    role: membership.role,
    is_team_manager: membership.is_team_manager,
    joined_at: membership.joined_at
  } : null;
};

userSchema.methods.setActiveOrganization = function(organizationId) {
  if (!this.settings) {
    this.settings = {};
  }
  
  // Check if user is a member of this organization
  const membership = this.organizations.find(org => 
    org.organization_id.toString() === organizationId.toString()
  );
  
  if (!membership) {
    throw new Error('User is not a member of this organization');
  }
  
  this.settings.active_organization_id = organizationId;
  
  // Update last accessed organizations
  if (!this.settings.last_accessed_organizations) {
    this.settings.last_accessed_organizations = [];
  }
  
  // Remove if already exists
  this.settings.last_accessed_organizations = this.settings.last_accessed_organizations.filter(
    org => org.organization_id.toString() !== organizationId.toString()
  );
  
  // Add to beginning
  this.settings.last_accessed_organizations.unshift({
    organization_id: organizationId,
    last_accessed_at: new Date()
  });
  
  // Keep only last 5
  this.settings.last_accessed_organizations = this.settings.last_accessed_organizations.slice(0, 5);
  
  return this.save();
};

userSchema.methods.isMemberOfOrganization = function(organizationId) {
  return this.organizations.some(org => 
    org.organization_id.toString() === organizationId.toString()
  );
};

userSchema.methods.hasRoleInOrganization = function(organizationId, requiredRole) {
  const membership = this.organizations.find(org => 
    org.organization_id.toString() === organizationId.toString()
  );
  
  if (!membership) return false;
  
  const roleHierarchy = { 'owner': 3, 'manager': 2, 'employee': 1 };
  const userRoleLevel = roleHierarchy[membership.role] || 0;
  const requiredRoleLevel = roleHierarchy[requiredRole] || 0;
  
  return userRoleLevel >= requiredRoleLevel;
};

userSchema.methods.getOrganizations = function() {
  return this.organizations.map(org => ({
    organization_id: org.organization_id,
    role: org.role,
    is_team_manager: org.is_team_manager,
    joined_at: org.joined_at
  }));
};

// Settings management methods
userSchema.methods.updateSettings = function(settingsUpdate) {
  if (!this.settings) {
    this.settings = {};
  }
  
  this.settings = { ...this.settings, ...settingsUpdate };
  return this.save();
};

userSchema.methods.updateNotificationSettings = function(notificationSettings) {
  if (!this.settings) {
    this.settings = {};
  }
  
  if (!this.settings.notifications) {
    this.settings.notifications = {};
  }
  
  this.settings.notifications = { ...this.settings.notifications, ...notificationSettings };
  return this.save();
};

// Remove sensitive data from JSON output
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.tokens;
  return userObject;
};

// Method to return safe user data for frontend
userSchema.methods.toSafeObject = function() {
  return {
    _id: this._id,
    first_name: this.first_name,
    last_name: this.last_name,
    username: this.username,
    email: this.email,
    type: this.type,
    organizations: this.organizations,
    settings: this.settings,
    date_of_birth: this.date_of_birth,
    start_date: this.start_date,
    phone_number: this.phone_number,
    department: this.department,
    position: this.position,
    gender: this.gender,
    avatar_url: this.avatar_url,
    is_active: this.is_active,
    last_login: this.last_login,
    created_at: this.created_at,
    updated_at: this.updated_at
  };
};

module.exports = mongoose.model('User', userSchema);
