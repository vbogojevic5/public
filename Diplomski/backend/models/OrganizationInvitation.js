const mongoose = require('mongoose');

const organizationInvitationSchema = new mongoose.Schema({
  organization_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  invited_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  invited_user_email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },
  invited_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  role: {
    type: String,
    enum: ['owner', 'manager', 'employee'],
    required: true,
    default: 'employee'
  },
  is_team_manager: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined', 'expired'],
    default: 'pending',
    index: true
  },
  expires_at: {
    type: Date,
    required: true,
    index: true
  },
  message: {
    type: String,
    maxlength: 500,
    trim: true
  },
  accepted_at: {
    type: Date
  },
  declined_at: {
    type: Date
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
organizationInvitationSchema.index({ organization_id: 1, status: 1 });
organizationInvitationSchema.index({ invited_user_email: 1, status: 1 });
organizationInvitationSchema.index({ invited_user_id: 1, status: 1 });
organizationInvitationSchema.index({ expires_at: 1 });

// TTL Index - Auto-delete expired invitations after 7 days
organizationInvitationSchema.index({ expires_at: 1 }, { expireAfterSeconds: 604800 }); // 7 days

// Pre-save middleware to set expiration date
organizationInvitationSchema.pre('save', function(next) {
  if (this.isNew && !this.expires_at) {
    // Set expiration to 7 days from now
    this.expires_at = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  }
  next();
});

// Pre-save middleware to check if invitation is expired
organizationInvitationSchema.pre('save', function(next) {
  if (this.status === 'pending' && this.expires_at && this.expires_at < new Date()) {
    this.status = 'expired';
  }
  next();
});

// Pre-save middleware to update updated_at
organizationInvitationSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Methods
organizationInvitationSchema.methods.accept = function(userId) {
  if (this.status !== 'pending') {
    throw new Error('Invitation is not pending');
  }
  
  if (this.expires_at < new Date()) {
    throw new Error('Invitation has expired');
  }

  this.status = 'accepted';
  this.invited_user_id = userId;
  this.accepted_at = new Date();
  return this.save();
};

organizationInvitationSchema.methods.decline = function() {
  if (this.status !== 'pending') {
    throw new Error('Invitation is not pending');
  }

  this.status = 'declined';
  this.declined_at = new Date();
  return this.save();
};

organizationInvitationSchema.methods.isExpired = function() {
  return this.expires_at < new Date();
};

organizationInvitationSchema.methods.canBeAccepted = function() {
  return this.status === 'pending' && !this.isExpired();
};

// Static methods
organizationInvitationSchema.statics.createInvitation = function(data) {
  const {
    organization_id,
    invited_by,
    invited_user_email,
    role = 'employee',
    is_team_manager = false,
    message
  } = data;

  return this.create({
    organization_id,
    invited_by,
    invited_user_email,
    role,
    is_team_manager,
    message,
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
  });
};

organizationInvitationSchema.statics.getPendingInvitations = function(organizationId) {
  return this.find({
    organization_id: organizationId,
    status: 'pending'
  })
    .populate('invited_by', 'first_name last_name username email')
    .sort({ created_at: -1 });
};

organizationInvitationSchema.statics.getUserInvitations = function(email) {
  return this.find({
    invited_user_email: email,
    status: 'pending'
  })
    .populate('organization_id', 'name description')
    .populate('invited_by', 'first_name last_name username email')
    .sort({ created_at: -1 });
};

organizationInvitationSchema.statics.acceptInvitation = function(invitationId, userId) {
  return this.findById(invitationId).then(invitation => {
    if (!invitation) {
      throw new Error('Invitation not found');
    }
    return invitation.accept(userId);
  });
};

organizationInvitationSchema.statics.declineInvitation = function(invitationId) {
  return this.findById(invitationId).then(invitation => {
    if (!invitation) {
      throw new Error('Invitation not found');
    }
    return invitation.decline();
  });
};

organizationInvitationSchema.statics.cleanupExpiredInvitations = function() {
  return this.updateMany(
    {
      status: 'pending',
      expires_at: { $lt: new Date() }
    },
    {
      status: 'expired'
    }
  );
};

organizationInvitationSchema.statics.getInvitationStats = function(organizationId) {
  return this.aggregate([
    { $match: { organization_id: mongoose.Types.ObjectId(organizationId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);
};

module.exports = mongoose.model('OrganizationInvitation', organizationInvitationSchema, 'organization_invitations');
