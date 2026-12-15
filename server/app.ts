import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { attachAuthSession } from './middleware.ts';
import { securityHeadersMiddleware } from './security.ts';
import { createAuthRouter } from './routes/auth.ts';
import { createAdminRouter } from './routes/admin.ts';
import { createCmsRouter } from './routes/cms.ts';
import { createMediaRouter } from './routes/media.ts';
import { createResearchRouter } from './routes/research.ts';

export interface CreateAppOptions {
  db: DatabaseSync;
  storageRoot?: string;
}

export function createApiApp(options: CreateAppOptions): express.Express {
  const { db, storageRoot } = options;
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);

  // Strict CORS policy: reflect only explicitly configured origins or same-origin
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    const configured = (process.env.CORS_ALLOWED_ORIGINS ?? '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const appUrl = process.env.APP_URL?.trim();
    if (appUrl) {
      try {
        configured.push(new URL(appUrl).origin);
      } catch {
        // Ignore invalid APP_URL
      }
    }

    if (origin && (configured.includes(origin) || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(attachAuthSession(db));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'mo-portal' });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/admin', createAdminRouter(db));
  app.use('/api', createCmsRouter(db));
  app.use('/api/media', createMediaRouter(db, storageRoot));
  app.use('/api/research', createResearchRouter(db));

  // Unmatched API routes return 404 JSON
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'مسیر API یافت نشد.' });
  });

  // Centralized sanitized error handler (never expose stack traces)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err.message);
    res.status(500).json({ error: 'خطای داخلی سرور رخ داده است.' });
  });

  return app;
}
