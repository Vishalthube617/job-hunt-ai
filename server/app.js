import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/authRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import { generalLimiter } from './middleware/rateLimiters.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    frameguard: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

function getAllowedOrigins() {
  return [
    process.env.CLIENT_ORIGIN || 'http://localhost:3000',
    process.env.APP_URL || '',
  ]
    .join(',')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function isSameOriginRequest(req, origin) {
  try {
    const originHost = new URL(origin).host;
    const forwardedHost = (req.headers['x-forwarded-host'] || '').toString().split(',')[0].trim();
    const requestHost = forwardedHost || req.headers.host;
    return Boolean(requestHost && originHost === requestHost);
  } catch {
    return false;
  }
}

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin;
    const allowedOrigins = getAllowedOrigins();

    if (!origin || allowedOrigins.includes(origin) || isSameOriginRequest(req, origin)) {
      return callback(null, { origin: true, credentials: true });
    }

    const err = new Error('Not allowed by CORS');
    err.statusCode = 403;
    return callback(err);
  })
);

app.use(express.json({ limit: '100kb' }));
app.use('/api', generalLimiter);

app.get('/api/health', (req, res) => {
  res.status(200).json({ ok: true, status: 'healthy' });
});

app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/resume', resumeRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
