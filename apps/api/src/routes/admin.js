import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { LOCALES, PLAN_IDS } from '@santa/shared/plans';
import { query } from '../db.js';
import { checkPassword, requireAdmin, signToken } from '../lib/auth.js';
import { notifyQueue } from '../lib/queue.js';
import { insertOrder } from './orders.js';
import { markPaid } from '../services/payments.js';

const QuickOrderSchema = z.object({
  childName: z.string().trim().min(2).max(40),
  childAge: z.coerce.number().int().min(0).max(120).optional().nullable(),
  achievements: z.string().trim().max(200).optional().default(''),
  wishes: z.string().trim().max(200).optional().default(''),
  parentName: z.string().trim().max(60).optional().default(''),
  email: z.union([z.string().trim().email(), z.literal('')]).optional().default(''),
  plan: z.enum(PLAN_IDS).default('magic'),
  locale: z.enum(LOCALES).default('ru'),
});

export default function adminRouter({ mediaDir }) {
  const r = Router();

  r.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), (req, res) => {
    if (!process.env.ADMIN_PASSWORD) return res.status(503).json({ error: 'admin_disabled' });
    if (!checkPassword(req.body?.password)) return res.status(401).json({ error: 'wrong_password' });
    res.json({ token: signToken() });
  });

  r.use(requireAdmin);

  r.get('/stats', async (_req, res, next) => {
    try {
      const [counts, revenue] = await Promise.all([
        query(`
          SELECT count(*)::int AS total,
                 count(*) FILTER (WHERE status = 'awaiting_payment')::int AS awaiting_payment,
                 count(*) FILTER (WHERE status IN ('pending','processing'))::int AS in_queue,
                 count(*) FILTER (WHERE status = 'ready')::int AS ready,
                 count(*) FILTER (WHERE status = 'failed')::int AS failed,
                 count(*) FILTER (WHERE created_at > now() - interval '1 day')::int AS today
            FROM orders`),
        // выручка — только реально оплаченные заказы с сайта
        query(`
          SELECT currency, sum(amount)::int AS sum FROM orders
           WHERE paid_at IS NOT NULL AND source = 'site' AND payment_id NOT IN ('free', 'admin')
           GROUP BY currency`),
      ]);
      res.json({
        ...counts.rows[0],
        revenue: Object.fromEntries(revenue.rows.map((r) => [r.currency, r.sum])),
      });
    } catch (e) {
      next(e);
    }
  });

  r.get('/orders', async (req, res, next) => {
    try {
      const { status, q } = req.query;
      const params = [];
      const where = [];
      if (status && status !== 'all') {
        params.push(status);
        where.push(`status = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        where.push(`(child_name ILIKE $${params.length} OR slug ILIKE $${params.length} OR email ILIKE $${params.length})`);
      }
      const { rows } = await query(
        `SELECT * FROM orders ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
          ORDER BY created_at DESC LIMIT 200`,
        params
      );
      res.json(rows);
    } catch (e) {
      next(e);
    }
  });

  // «Видео в один клик»: заказ создаётся уже оплаченным и сразу уходит на генерацию
  r.post('/orders', async (req, res, next) => {
    try {
      const parsed = QuickOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'validation', issues: parsed.error.flatten().fieldErrors });
      }
      const order = await insertOrder(parsed.data, { status: 'pending', source: 'admin', paymentId: 'admin' });
      notifyQueue();
      res.status(201).json(order);
    } catch (e) {
      next(e);
    }
  });

  // Сгенерировать / перегенерировать видео
  r.post('/orders/:id/generate', async (req, res, next) => {
    try {
      const { rows } = await query(
        `UPDATE orders SET status = 'pending', attempts = 0, error = NULL,
                paid_at = COALESCE(paid_at, now()), payment_id = COALESCE(payment_id, 'admin'),
                updated_at = now()
          WHERE id = $1 AND status <> 'processing' RETURNING *`,
        [req.params.id]
      );
      if (!rows[0]) return res.status(409).json({ error: 'busy_or_missing' });
      notifyQueue();
      res.json(rows[0]);
    } catch (e) {
      next(e);
    }
  });

  // Отметить оплаченным вручную (например, оплатили переводом)
  r.post('/orders/:id/mark-paid', async (req, res, next) => {
    try {
      const { rows } = await query('SELECT slug FROM orders WHERE id = $1', [req.params.id]);
      if (!rows[0]) return res.status(404).json({ error: 'not_found' });
      const order = await markPaid(rows[0].slug, 'manual');
      if (!order) return res.status(409).json({ error: 'not_awaiting_payment' });
      res.json(order);
    } catch (e) {
      next(e);
    }
  });

  r.delete('/orders/:id', async (req, res, next) => {
    try {
      const { rows } = await query('DELETE FROM orders WHERE id = $1 RETURNING slug', [req.params.id]);
      if (!rows[0]) return res.status(404).json({ error: 'not_found' });
      const dir = path.join(mediaDir, path.basename(rows[0].slug));
      await fs.rm(dir, { recursive: true, force: true });
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  });

  r.get('/feedback', async (_req, res, next) => {
    try {
      const { rows } = await query('SELECT * FROM feedback ORDER BY created_at DESC LIMIT 200');
      res.json(rows);
    } catch (e) {
      next(e);
    }
  });

  return r;
}
