import rateLimit from 'express-rate-limit';
import env from '../config/env';

export const authRateLimiter = rateLimit({
  windowMs: parseInt(env.RATE_LIMIT_WINDOW_MS),
  max: 5, // 5 requests per window for auth endpoints
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});

export const apiRateLimiter = rateLimit({
  windowMs: parseInt(env.RATE_LIMIT_WINDOW_MS),
  max: parseInt(env.RATE_LIMIT_MAX_REQUESTS),
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    const path = req.path || '';
    const originalUrl = req.originalUrl || '';
    const method = req.method || '';
    
    // Check both path and originalUrl to handle different mounting scenarios
    const checkPath = (p: string) => {
      // Skip rate limiting for admin routes (they have their own limiter)
      if (p.startsWith('/admin') || p.includes('/admin/')) {
        return true;
      }
      
      // Skip admin message routes - these are admin-only endpoints
      // GET /api/messages/all - get all conversations
      // GET /api/messages/user/:userId - get messages for specific user  
      // POST /api/messages/:userId - admin sends message to user (not POST /api/messages which is user sending)
      if (p === '/messages/all' || 
          p.includes('/messages/all') ||
          p.startsWith('/messages/user/') ||
          p.includes('/messages/user/') ||
          (method === 'POST' && (p.startsWith('/messages/') || p.includes('/messages/')) && 
           p !== '/messages' && !p.includes('/unread-count'))) {
        return true;
      }
      
      return false;
    };
    
    if (checkPath(path) || checkPath(originalUrl)) {
      return true;
    }
    
    // Skip rate limiting for notification/polling endpoints (they have their own limiter)
    if (path.includes('/messages/unread-count') || originalUrl.includes('/messages/unread-count') ||
        (path.includes('/notifications') && method === 'GET') ||
        (originalUrl.includes('/notifications') && method === 'GET')) {
      return true;
    }
    return false;
  },
});

// Admin-specific rate limiter with higher limits for admin operations
export const adminRateLimiter = rateLimit({
  windowMs: 60000, // 1 minute
  max: 100, // 100 requests per minute (allows frequent polling)
  message: 'Too many admin requests, please slow down',
  standardHeaders: true,
  legacyHeaders: false,
});

export const uploadRateLimiter = rateLimit({
  windowMs: 3600000, // 1 hour
  max: 10, // 10 uploads per hour
  message: 'Too many file uploads, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});

// More lenient rate limiter for notification/polling endpoints
export const notificationRateLimiter = rateLimit({
  windowMs: 60000, // 1 minute
  max: 20, // 20 requests per minute (allows polling every 3 seconds if needed)
  message: 'Too many requests, please slow down',
  standardHeaders: true,
  legacyHeaders: false,
});
