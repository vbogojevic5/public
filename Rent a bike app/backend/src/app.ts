import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import env from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { apiRateLimiter } from './middleware/rateLimiter';
import authRoutes from './routes/authRoutes';
import logger from './utils/logger';

const app: Application = express();


app.set('trust proxy', 1);


app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({
  origin: (origin, callback) => {
    
    if (env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      
      const allowedOrigins = [env.CORS_ORIGIN_MOBILE, env.CORS_ORIGIN_WEB];
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true,
}));


app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));


app.use('/api', apiRateLimiter);


app.use('/uploads', (req, res, next) => {
  
  const origin = req.headers.origin;
  if (env.NODE_ENV === 'development' || 
      (origin && (origin === env.CORS_ORIGIN_MOBILE || origin === env.CORS_ORIGIN_WEB))) {
    res.header('Access-Control-Allow-Origin', origin || '*');
    res.header('Access-Control-Allow-Credentials', 'true');
  }
  next();
}, express.static(path.join(__dirname, '../uploads')));



app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});


import bikeRoutes from './routes/bikeRoutes';
import rentalRoutes from './routes/rentalRoutes';
import parkingZoneRoutes from './routes/parkingZoneRoutes';
import reservationRoutes from './routes/reservationRoutes';
import problemReportRoutes from './routes/problemReportRoutes';
import messageRoutes from './routes/messageRoutes';
import paymentRoutes from './routes/paymentRoutes';
import notificationRoutes from './routes/notificationRoutes';
import adminRoutes from './routes/adminRoutes';
import uploadRoutes from './routes/uploadRoutes';

app.use('/api/auth', authRoutes);
app.use('/api/bikes', bikeRoutes);
app.use('/api/rentals', rentalRoutes);
app.use('/api/parking-zones', parkingZoneRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/problems', problemReportRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);


app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});


app.use(errorHandler);

export default app;
