const mongoose = require('mongoose');
const crypto = require('crypto');

const slackIntegrationSchema = new mongoose.Schema({
  team_id: {
    type: String,
    required: true,
    trim: true
  },
  access_token: {
    type: String,
    required: true,
    select: false // Hidden from queries by default
  },
  bot_user_id: {
    type: String,
    trim: true
  },
  team_name: {
    type: String,
    trim: true
  },
  scope: {
    type: String,
    trim: true
  },
  channels: [{
    channel_id: {
      type: String,
      required: true,
      trim: true
    },
    channel_name: {
      type: String,
      required: true,
      trim: true
    },
    is_default: {
      type: Boolean,
      default: false
    }
  }],
  webhook_url: {
    type: String,
    trim: true
  },
  is_active: {
    type: Boolean,
    default: true
  },
  last_sync_at: {
    type: Date
  },
  last_error_at: {
    type: Date
  },
  last_error: {
    type: String,
    maxlength: 1000,
    trim: true
  }
}, { _id: false });

const integrationsSchema = new mongoose.Schema({
  slack: {
    type: slackIntegrationSchema,
    default: null
  }
  // Future integrations can be added here
  // teams: { type: teamsIntegrationSchema, default: null },
  // discord: { type: discordIntegrationSchema, default: null }
}, { _id: false });

const organizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
    unique: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  industry: {
    type: String,
    trim: true,
    maxlength: 100
  },
  size: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '500+'],
    default: '1-10'
  },
  member_count: {
    type: Number,
    default: 0,
    min: 0
  },
  approved: {
    type: Boolean,
    default: false,
    index: true
  },
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  owner: {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    username: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true
    },
    first_name: {
      type: String,
      required: true,
      trim: true
    },
    last_name: {
      type: String,
      required: true,
      trim: true
    }
  },
  website: {
    type: String,
    trim: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    zip_code: String
  },
  integrations: {
    type: integrationsSchema,
    default: {}
  },
  task_types: {
    type: [String],
    default: []
  },
  avatar_url: {
    type: String,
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

// Indexes
organizationSchema.index({ created_by: 1 });
organizationSchema.index({ approved: 1, created_at: -1 });

// Pre-save middleware to update updated_at
organizationSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Encryption key (in production, this should be in environment variables)
const ENCRYPTION_KEY = process.env.SLACK_ENCRYPTION_KEY || 'default-encryption-key-32-chars-long';
const ALGORITHM = 'aes-256-cbc';

// Helper functions for encryption/decryption
function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY.substring(0, 32)), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(encryptedText) {
  const textParts = encryptedText.split(':');
  const iv = Buffer.from(textParts.shift(), 'hex');
  const encrypted = textParts.join(':');
  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY.substring(0, 32)), iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Pre-save middleware to encrypt access token
organizationSchema.pre('save', function(next) {
  if (this.integrations && this.integrations.slack && this.integrations.slack.access_token && this.isModified('integrations.slack.access_token')) {
    this.integrations.slack.access_token = encrypt(this.integrations.slack.access_token);
  }
  next();
});

// Methods
organizationSchema.methods.approve = function() {
  this.approved = true;
  return this.save();
};

organizationSchema.methods.reject = function() {
  this.approved = false;
  return this.save();
};

organizationSchema.methods.setSlackIntegration = function(integrationData) {
  if (!this.integrations) {
    this.integrations = {};
  }
  this.integrations.slack = {
    ...integrationData,
    is_active: true,
    last_sync_at: new Date()
  };
  // Use updateOne to avoid validation issues
  return this.constructor.updateOne(
    { _id: this._id },
    { 
      $set: { 
        'integrations.slack': this.integrations.slack 
      } 
    }
  );
};

organizationSchema.methods.getSlackAccessToken = function() {
  if (!this.integrations || !this.integrations.slack || !this.integrations.slack.access_token) {
    return null;
  }
  
  try {
    // Check if token is encrypted (contains ':') or plain text
    if (this.integrations.slack.access_token.includes(':')) {
      const decrypted = decrypt(this.integrations.slack.access_token);
      return decrypted;
    } else {
      return this.integrations.slack.access_token;
    }
  } catch (error) {
    console.error('Error decrypting access token:', error);
    return this.integrations.slack.access_token;
  }
};

organizationSchema.methods.isSlackActive = function() {
  if (!this.integrations || !this.integrations.slack) {
    return false;
  }
  
  const slackIntegration = this.integrations.slack;
  // Check if integration exists and is marked as active
  // Don't check access_token directly since it's encrypted
  return !!(slackIntegration.is_active && slackIntegration.team_id && slackIntegration.bot_user_id);
};

organizationSchema.methods.updateSlackSync = function() {
  if (this.integrations && this.integrations.slack) {
    this.integrations.slack.last_sync_at = new Date();
    this.integrations.slack.last_error = null;
    this.integrations.slack.last_error_at = null;
    return this.constructor.updateOne(
      { _id: this._id },
      { 
        $set: { 
          'integrations.slack.last_sync_at': this.integrations.slack.last_sync_at,
          'integrations.slack.last_error': null,
          'integrations.slack.last_error_at': null
        } 
      }
    );
  }
  return Promise.resolve(this);
};

organizationSchema.methods.recordSlackError = function(error) {
  if (this.integrations && this.integrations.slack) {
    this.integrations.slack.last_error = error.message || error.toString();
    this.integrations.slack.last_error_at = new Date();
    return this.constructor.updateOne(
      { _id: this._id },
      { 
        $set: { 
          'integrations.slack.last_error': this.integrations.slack.last_error,
          'integrations.slack.last_error_at': this.integrations.slack.last_error_at
        } 
      }
    );
  }
  return Promise.resolve(this);
};

organizationSchema.methods.deactivateSlack = function() {
  if (this.integrations && this.integrations.slack) {
    // Completely remove the Slack integration object
    return this.constructor.updateOne(
      { _id: this._id },
      { 
        $unset: { 
          'integrations.slack': 1
        } 
      }
    );
  }
  return Promise.resolve(this);
};

// Static methods
organizationSchema.statics.getPendingApprovals = function() {
  return this.find({ approved: false })
    .populate('created_by', 'first_name last_name username email')
    .sort({ created_at: -1 });
};

// Method to increment member count when user joins
organizationSchema.statics.incrementMemberCount = function(organizationId) {
  return this.findByIdAndUpdate(
    organizationId,
    { $inc: { member_count: 1 } },
    { new: true }
  );
};

// Method to decrement member count when user leaves
organizationSchema.statics.decrementMemberCount = function(organizationId) {
  return this.findByIdAndUpdate(
    organizationId,
    { $inc: { member_count: -1 } },
    { new: true }
  );
};

// Method to recalculate member count from actual members
organizationSchema.statics.recalculateMemberCount = async function(organizationId) {
  const User = require('./User');
  const memberCount = await User.countDocuments({
    'organizations.organization_id': organizationId
  });
  
  return this.findByIdAndUpdate(
    organizationId,
    { member_count: memberCount },
    { new: true }
  );
};

organizationSchema.statics.getApprovedOrganizations = function() {
  return this.find({ approved: true })
    .populate('created_by', 'first_name last_name username email')
    .sort({ created_at: -1 });
};

organizationSchema.statics.getUserOrganizations = function(userId) {
  return this.find({ created_by: userId })
    .sort({ created_at: -1 });
};

// Virtual for status field
organizationSchema.virtual('status').get(function() {
  if (this.approved === true) return 'approved';
  if (this.approved === false) return 'pending';
  return 'pending';
});

// Ensure virtual fields are serialized
organizationSchema.set('toJSON', { virtuals: true });
organizationSchema.set('toObject', { virtuals: true });

// Virtual for display purposes (without sensitive data)
organizationSchema.methods.toSafeJSON = function() {
  const obj = this.toObject();
  if (obj.integrations && obj.integrations.slack && obj.integrations.slack.access_token) {
    delete obj.integrations.slack.access_token;
  }
  return obj;
};

module.exports = mongoose.model('Organization', organizationSchema);
