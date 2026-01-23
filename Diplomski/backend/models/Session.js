const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  start_time: {
    type: Date,
    required: true,
    default: Date.now
  },
  end_time: {
    type: Date
  },
  active: {
    type: Boolean,
    default: true,
    index: true
  },
  last_ping: {
    type: Date,
    default: Date.now
  },
  ip_address: {
    type: String,
    trim: true,
    maxlength: 45 // IPv6 max length
  },
  user_agent: {
    type: String,
    trim: true,
    maxlength: 500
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
sessionSchema.index({ user_id: 1, active: 1 });
sessionSchema.index({ last_ping: 1 });
sessionSchema.index({ active: 1, last_ping: 1 });

// TTL Index - Auto-delete sessions older than 30 days
sessionSchema.index({ created_at: 1 }, { expireAfterSeconds: 2592000 }); // 30 days

// Pre-save middleware to update updated_at
sessionSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Methods
sessionSchema.methods.ping = function() {
  this.last_ping = new Date();
  return this.save();
};

sessionSchema.methods.end = function() {
  this.active = false;
  this.end_time = new Date();
  return this.save();
};

sessionSchema.methods.isExpired = function() {
  const now = new Date();
  const timeSinceLastPing = now - this.last_ping;
  const tenMinutes = 10 * 60 * 1000; // 10 minutes in milliseconds
  return timeSinceLastPing > tenMinutes;
};

// Static methods
sessionSchema.statics.createSession = function(userId, ipAddress, userAgent) {
  return this.create({
    user_id: userId,
    ip_address: ipAddress,
    user_agent: userAgent
  });
};

sessionSchema.statics.findActiveSession = function(userId) {
  return this.findOne({ user_id: userId, active: true });
};

sessionSchema.statics.cleanupExpiredSessions = function() {
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  return this.updateMany(
    { 
      active: true, 
      last_ping: { $lt: tenMinutesAgo } 
    },
    { 
      active: false, 
      end_time: new Date() 
    }
  );
};

sessionSchema.statics.getUserSessions = function(userId, limit = 50) {
  return this.find({ user_id: userId })
    .sort({ created_at: -1 })
    .limit(limit);
};

module.exports = mongoose.model('Session', sessionSchema);
