import http from 'http';
import app from './app';
import env from './config/env';
import logger from './utils/logger';
import { initializeSocket } from './socket/socketHandler';
import { startScheduler, stopScheduler } from './services/schedulerService';

const PORT = parseInt(env.PORT) || 5000;

const httpServer = http.createServer(app);

// Initialize Socket.io
const io = initializeSocket(httpServer);
app.set('io', io);

const server = httpServer.listen(PORT, '0.0.0.0', () => {
  logger.info(`Server running on http://0.0.0.0:${PORT} (accessible at http://192.168.0.32:${PORT}) in ${env.NODE_ENV} mode`);
  
  // Start background job scheduler
  startScheduler();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  stopScheduler();
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  stopScheduler();
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});
