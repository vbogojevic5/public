const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticateToken = async (req, res, next) => {
  try {
    // Try to get token from cookie first (preferred method)
    let token = req.cookies.authToken;
    
    // Fallback to Authorization header for backward compatibility
    if (!token) {
      const authHeader = req.header('Authorization');
      token = authHeader && authHeader.replace('Bearer ', '');
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key');
    
    // Check if user exists and token is still valid
    const user = await User.findById(decoded.user_id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. User not found.'
      });
    }

    // Check if token exists in user's tokens array
    const tokenExists = user.tokens.some(t => t.token === token);
    if (!tokenExists) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Token not found in user session.'
      });
    }

    // Add user data to request
    req.user = {
      user_id: decoded.user_id,
      type: user.type,
      organizations: user.organizations,
      active_organization_id: user.settings?.active_organization_id
    };
    
    next();

  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error during authentication.'
    });
  }
};

module.exports = { authenticateToken };
