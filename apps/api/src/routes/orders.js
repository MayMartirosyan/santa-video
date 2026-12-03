import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { uniqueOrderSlug } from '../lib/slug.js';

const OrderSchema = z.object({
  childName: z.string().trim().min(2, 'Укажите имя ребёнка').max(40),
  childAge: z.coerce.number().int().min(0).max(120).optional().nullable(),
  achievements: z.string().trim().max(200).optional().default(''),
  wishes: z.string().trim().max(200).optional().default(''),
  parentName: z.string().trim().min(2, 'Укажите ваше имя').max(60),
  email: z.string().trim().email('Некорректный e-mail'),
  plan: z.enum(['classic', 'magic', 'premium']).default('classic'),
});

// Что можно показывать публично на странице /orders/:slug (без e-mail и т.п.)
const publicOrder = (o) => ({
  slug: o.slug,
  childName: o.child_name,
  plan: o.plan,
  status: o.status,
  videoUrl: o.video_url,
  posterUrl: o.poster_url,
  createdAt: o.created_at,
});

export default function ordersRouter({ onCreated } = {}) {
  const r = Router();

  r.post('/', async (req, res, next) => {
    try {
      const parsed = OrderSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'validation', issues: parsed.error.flatten().fieldErrors });
      }
      const d = parsed.data;

      // Здесь удобно подключить оплату: создавать заказ со статусом 'awaiting_payment'
      // и переводить в 'pending' из вебхука платёжной системы.
      let order;
      for (let attempt = 0; attempt < 3 && !order; attempt++) {
        const slug = await uniqueOrderSlug(d.childName);
        try {
          const { rows } = await query(
            `INSERT INTO orders (slug, child_name, child_age, achievements, wishes, parent_name, email, plan)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
            [slug, d.childName, d.childAge ?? null, d.achievements, d.wishes, d.parentName, d.email, d.plan]
          );
          order = rows[0];
        } catch (e) {
          if (e.code !== '23505') throw e; // гонка за slug — пробуем ещё раз
        }
      }
      if (!order) throw new Error('Could not allocate slug');

      onCreated?.(order);
      res.status(201).json(publicOrder(order));
    } catch (e) {
      next(e);
    }
  });

  r.get('/:slug', async (req, res, next) => {
    try {
      const { rows } = await query('SELECT * FROM orders WHERE slug = $1', [req.params.slug]);
      if (!rows[0]) return res.status(404).json({ error: 'not_found' });
      res.json(publicOrder(rows[0]));
    } catch (e) {
      next(e);
    }
  });

  return r;
}
