import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { departmentsRouter } from './modules/departments/departments.routes.js';
import { kpisRouter } from './modules/kpis/kpis.routes.js';
import { dashboardRouter } from './modules/dashboard/dashboard.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const adminPublicDir = path.join(__dirname, '..', 'public');
const frontendDistDir = path.join(__dirname, '..', '..', 'frontend', 'dist');
const hasFrontendDist = fs.existsSync(path.join(frontendDistDir, 'index.html'));
const serveFrontendPortal = hasFrontendDist && env.NODE_ENV !== 'test';

const noCacheStaticOptions = {
  etag: false,
  lastModified: false,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  },
};

export function createApp() {
  const app = express();

  const corsOrigin =
    env.CORS_ORIGIN === '*'
      ? true
      : env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean);

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'upgrade-insecure-requests': null,
        },
      },
      hsts: false,
    })
  );
  app.use(cors({ origin: corsOrigin, credentials: true }));
  app.use(express.json({ limit: '10mb' }));
  app.use('/admin', express.static(adminPublicDir, noCacheStaticOptions));

  if (serveFrontendPortal) {
    app.use('/', express.static(frontendDistDir));
  } else {
    app.use('/', express.static(adminPublicDir, noCacheStaticOptions));
  }

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'optiboard-backend', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/departments', departmentsRouter);
  app.use('/api/kpis', kpisRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/admin', adminRouter);

  if (serveFrontendPortal) {
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/admin') || req.path === '/health') {
        return next();
      }
      res.sendFile(path.join(frontendDistDir, 'index.html'));
    });
  }

  app.use(errorHandler);

  return app;
}
