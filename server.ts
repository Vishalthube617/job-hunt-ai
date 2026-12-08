import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import { createServer as createViteServer } from 'vite';
import apiApp from './server/app.js';
import { connectDB } from './server/config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, 'server/.env') });
dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  if (process.env.MONGODB_URI) {
    try {
      await connectDB();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('Initial MongoDB connection failed (will retry on API requests):', msg);
    }
  } else {
    console.warn('MONGODB_URI is not set. Database API routes will return 503 until configured.');
  }

  const server = express();

  server.use(async (req, res, next) => {
    if (!req.path.startsWith('/api')) {
      return next();
    }
    if (req.path !== '/api/health' && mongoose.connection.readyState !== 1) {
      if (!process.env.MONGODB_URI) {
        return res.status(500).json({
          error: 'Database is not configured. Set MONGODB_URI in server/.env or Secrets.',
        });
      }
      try {
        await connectDB();
      } catch {
        return res.status(500).json({
          error:
            'Cannot connect to MongoDB Atlas. Verify MONGODB_URI and allow cloud IP access (0.0.0.0/0) in Atlas Network Access.',
        });
      }
    }
    return apiApp(req, res, next);
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    server.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    server.use(express.static(distDir));
    server.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`JobPilot dev server listening on http://localhost:${PORT}`);
  });
}

startServer();
