import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import ordersRouter from './routes/orders.js';
import feedbackRouter from './routes/feedback.js';
import paymentsRouter, { stripeWebhook } from './routes/payments.js';
import adminRouter from './routes/admin.js';
import { startWorker } from './worker/videoWorker.js';
import { setQueueTick } from './lib/queue.js';
import { provider } from './services/payments.js';
import { query } from './db.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const mediaDir = path.join(root, 'media');
fs.mkdirSync(mediaDir, { recursive: true });

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.WEB_ORIGIN || 'http://localhost:3000' }));

// Вебхук Stripe читает «сырое» тело — подключаем до express.json()
app.post('/api/payments/stripe/webhook', ...stripeWebhook);

app.use(express.json({ limit: '100kb' }));
app.use('/api', (_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex');
  next();
});

const writeLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });

// Готовые ролики и постеры
// Видео детей не должны попадать в поиск
app.use(
  '/media',
  express.static(mediaDir, {
    maxAge: '7d',
    fallthrough: false,
    setHeaders: (res) => res.setHeader('X-Robots-Tag', 'noindex, nofollow, noimageindex'),
  })
);

app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({ ok: true, db: 'up', payments: provider() });
  } catch {
    res.status(503).json({ ok: false, db: 'down' });
  }
});

app.use('/api/orders', (req, res, next) => (req.method === 'POST' ? writeLimiter(req, res, next) : next()));
app.use('/api/orders', ordersRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/feedback', writeLimiter, feedbackRouter);
app.use('/api/admin', adminRouter({ mediaDir }));

app.use((_req, res) => res.status(404).json({ error: 'not_found' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: 'internal' });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`🎅 API on http://localhost:${port}  (payments: ${provider()})`);
  if (!process.env.ADMIN_PASSWORD) console.warn('⚠️  ADMIN_PASSWORD не задан — админка отключена');
  if (process.env.DISABLE_WORKER !== '1') {
    const worker = startWorker({ mediaDir });
    setQueueTick(worker.tick);
  }
});
