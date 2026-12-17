import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env, isProduction } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import adminRoutes from './routes/admin.routes.js';
import authRoutes from './routes/auth.routes.js';
import billingRoutes from './routes/billing.routes.js';
import deviceRoutes from './routes/device.routes.js';
import healthRoutes from './routes/health.routes.js';
import jobRoutes from './routes/jobs.routes.js';
import menuRoutes from './routes/menu.routes.js';
import orderRoutes from './routes/orders.routes.js';
import publicRoutes from './routes/public.routes.js';
import pushRoutes from './routes/push.routes.js';
import restaurantRoutes from './routes/restaurant.routes.js';
import uploadRoutes from './routes/upload.routes.js';

export const app = express();

// Render runs one proxy in front of the app; trusting it lets rate limits see the real client IP.
// Only in production, so X-Forwarded-For cannot be faked to dodge limits locally.
if (isProduction) {
  app.set('trust proxy', 1);
}

app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use('/api', apiLimiter);
app.use(express.json({ limit: '10kb' }));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/restaurant', restaurantRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/push', pushRoutes);

app.use(notFound);
app.use(errorHandler);
