import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { seedDatabase } from './db/seed.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import bookingRoutes from './routes/bookings.js';
import guestRoutes from './routes/guest.js';
import operationsRoutes from './routes/operations.js';
import partnerRoutes from './routes/partners.js';
import managementRoutes from './routes/management.js';
import membershipRoutes from './routes/memberships.js';
import ownerPortalRoutes from './routes/ownerPortal.js';
import investorPortalRoutes from './routes/investorPortal.js';
import adminMembershipRoutes from './routes/adminMemberships.js';

let initPromise: Promise<void> | null = null;

async function ensureServerlessDbReady(): Promise<void> {
  if (!process.env.VERCEL) return;
  if (!process.env.DATABASE_URL) {
    throw Object.assign(
      new Error('DATABASE_URL environment variable is not configured on Vercel.'),
      { statusCode: 503 }
    );
  }
  if (!initPromise) {
    initPromise = seedDatabase().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = env.clientOrigin
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (process.env.VERCEL_URL) {
    allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, true);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      if (process.env.VERCEL && !process.env.DATABASE_URL) {
        res.status(503).json({
          status: 'degraded',
          service: 'brindhavanam-api',
          database: 'missing_database_url',
          error: 'Set DATABASE_URL in Vercel Environment Variables to connect PostgreSQL.',
        });
        return;
      }
      await pool.query('SELECT 1');
      res.json({
        status: 'ok',
        service: 'brindhavanam-api',
        database: 'postgresql_connected',
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      res.status(503).json({
        status: 'degraded',
        service: 'brindhavanam-api',
        database: 'disconnected',
        error: err.message,
      });
    }
  });

  app.use('/api', async (req, _res, next) => {
    if (req.path === '/health') {
      next();
      return;
    }
    try {
      await ensureServerlessDbReady();
      next();
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/guest', guestRoutes);
  app.use('/api/operations', operationsRoutes);
  app.use('/api/partners', partnerRoutes);
  app.use('/api/management', managementRoutes);
  app.use('/api/memberships', membershipRoutes);
  app.use('/api/owner', ownerPortalRoutes);
  app.use('/api/investor', investorPortalRoutes);
  app.use('/api/management/memberships', adminMembershipRoutes);

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled API error:', err);
    res.status(err.statusCode || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  return app;
}
