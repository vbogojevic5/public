import rateLimit from 'express-rate-limit';
import env from '../config/env';

export const authRateLimiter = rateLimit({
  windowMs: parseInt(env.RATE_LIMIT_WINDOW_MS),
  max: 5, 
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});

export const apiRateLimiter = rateLimit({
  windowMs: parseInt(env.RATE_LIMIT_WINDOW_MS),
  max: env.NODE_ENV === 'development' ? 2000 : parseInt(env.RATE_LIMIT_MAX_REQUESTS),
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
    
    
    if (path.includes('/messages/unread-count') || originalUrl.includes('/messages/unread-count') ||
        (path.includes('/notifications') && method === 'GET') ||
        (originalUrl.includes('/notifications') && method === 'GET')) {
      return true;
    }
    return false;
  },
});


export const adminRateLimiter = rateLimit({
  windowMs: 60000, 
  max: 100, 
  message: 'Too many admin requests, please slow down',
  standardHeaders: true,
  legacyHeaders: false,
});

export const uploadRateLimiter = rateLimit({
  windowMs: 3600000, 
  max: 10, 
  message: 'Too many file uploads, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});


export const notificationRateLimiter = rateLimit({
  windowMs: 60000, 
  max: 20, 
  message: 'Too many requests, please slow down',
  standardHeaders: true,
  legacyHeaders: false,
});
