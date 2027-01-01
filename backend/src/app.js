import { randomUUID } from 'node:crypto';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { AppError } from './lib/errors.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { checkOrigin } from './middleware/origin.js';
import authRoutes from './modules/auth/routes.js';
import dishRoutes from './modules/dishes/routes.js';
import restaurantRoutes from './modules/restaurants/routes.js';
import { requireAuth, requireRole } from './modules/auth/middleware.js';

const app = express();
const allowedOrigins = new Set([env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173']);

app.disable('x-powered-by');
app.use((req, res, next) => {
  req.id = req.get('x-request-id')?.slice(0, 80) || randomUUID();
  res.setHeader('x-request-id', req.id);
  next();
});
app.use(helmet());
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'This request origin is not allowed.'));
  },
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(checkOrigin);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'foodview-api', timestamp: new Date().toISOString() });
});
app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/dishes', dishRoutes);
app.get('/api/cart', requireAuth, requireRole('CUSTOMER'), (_req, res) => res.json({ items: [] }));
app.get('/api/partner/overview', requireAuth, requireRole('FOOD_PARTNER'), (_req, res) => res.json({ ready: false }));
app.get('/api', (_req, res) => res.json({ name: 'FoodView API', version: '1.0.0' }));

app.use(notFound);
app.use(errorHandler);

export default app;
