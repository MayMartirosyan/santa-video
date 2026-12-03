import { Router } from 'express';
import { z } from 'zod';
import { LOCALES, PLAN_IDS, priceFor } from '@santa/shared/plans';
import { query } from '../db.js';
import { uniqueOrderSlug } from '../lib/slug.js';
import { notifyQueue } from '../lib/queue.js';
import { createCheckout, provider } from '../services/payments.js';

// Сообщения об ошибках — коды, сайт переводит их на нужный язык
export const OrderSchema = z.object({
  childName: z.string().trim().min(2, 'too_short').max(40, 'too_long'),
  childAge: z.coerce.number().int().min(0).max(120).optional().nullable(),
  achievements: z.string().trim().max(200, 'too_long').optional().default(''),
  wishes: z.string().trim().max(200, 'too_long').optional().default(''),
  parentName: z.string().trim().min(2, 'too_short').max(60, 'too_long'),
  email: z.string().trim().email('invalid_email'),
  plan: z.enum(PLAN_IDS).default('magic'),
  locale: z.enum(LOCALES).default('ru'),
});

// Что можно показывать публично (без e-mail и данных родителя)
export const publicOrder = (o) => ({
  slug: o.slug,
  childName: o.child_name,
  plan: o.plan,
  locale: o.locale,
  amount: o.amount,
  currency: o.currency,
  status: o.status,
  videoUrl: o.video_url,
  posterUrl: o.poster_url,
  createdAt: o.created_at,
});

/** Создаёт заказ с уникальным slug. Используется и сайтом, и админкой. */
export async function insertOrder(d, { status, source = 'site', paymentId = null }) {
  const { amount, currency } = priceFor(d.plan, d.locale);
  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = await uniqueOrderSlug(d.childName);
    try {
      const { rows } = await query(
        `INSERT INTO orders (slug, child_name, child_age, achievements, wishes, parent_name, email,
                             plan, locale, amount, currency, status, source, payment_id, paid_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,
                 CASE WHEN $12 = 'pending' THEN now() END)
         RETURNING *`,
        [slug, d.childName, d.childAge ?? null, d.achievements || '', d.wishes || '', d.parentName || null,
         d.email || null, d.plan, d.locale, amount, currency, status, source, paymentId]
      );
      return rows[0];
    } catch (e) {
      if (e.code !== '23505') throw e; // гонка за slug — пробуем ещё раз
    }
  }
  throw new Error('Could not allocate slug');
}

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const parsed = OrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'validation', issues: parsed.error.flatten().fieldErrors });
    }
    const free = provider() === 'none';
    const order = await insertOrder(parsed.data, {
      status: free ? 'pending' : 'awaiting_payment',
      paymentId: free ? 'free' : null,
    });

    if (free) {
      notifyQueue();
      return res.status(201).json({ ...publicOrder(order), checkoutUrl: `/${order.locale}/orders/${order.slug}` });
    }
    const { url } = await createCheckout(order);
    res.status(201).json({ ...publicOrder(order), checkoutUrl: url });
  } catch (e) {
    next(e);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM orders WHERE slug = $1', [req.params.slug]);
    if (!rows[0]) return res.status(404).json({ error: 'not_found' });
    res.json(publicOrder(rows[0]));
  } catch (e) {
    next(e);
  }
});

// Повторная ссылка на оплату (если человек закрыл страницу оплаты)
router.post('/:slug/checkout', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM orders WHERE slug = $1', [req.params.slug]);
    const order = rows[0];
    if (!order) return res.status(404).json({ error: 'not_found' });
    if (order.status !== 'awaiting_payment') return res.status(409).json({ error: 'already_paid' });
    const { url } = await createCheckout(order);
    res.json({ checkoutUrl: url });
  } catch (e) {
    next(e);
  }
});

export default router;
