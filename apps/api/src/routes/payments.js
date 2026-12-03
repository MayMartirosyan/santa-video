import express, { Router } from 'express';
import { markPaid, provider, verifyStripeSignature } from '../services/payments.js';

const router = Router();

// Тестовая оплата: кнопка «Оплатить» на странице /checkout. Работает только при PAYMENT_PROVIDER=mock
router.post('/mock/:slug/confirm', async (req, res, next) => {
  try {
    if (provider() !== 'mock') return res.status(403).json({ error: 'mock_disabled' });
    const order = await markPaid(req.params.slug, `mock_${Date.now()}`);
    if (!order) return res.status(409).json({ error: 'not_awaiting_payment' });
    res.json({ ok: true, slug: order.slug, locale: order.locale });
  } catch (e) {
    next(e);
  }
});

// Вебхук Stripe. Важно: raw body, подключается в index.js ДО express.json()
export const stripeWebhook = [
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const raw = req.body.toString('utf8');
    if (!verifyStripeSignature(raw, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)) {
      return res.status(400).send('bad signature');
    }
    const event = JSON.parse(raw);
    if (event.type === 'checkout.session.completed' && event.data.object.payment_status === 'paid') {
      const session = event.data.object;
      const slug = session.metadata?.slug || session.client_reference_id;
      await markPaid(slug, session.payment_intent || session.id).catch((e) => console.error(e));
    }
    res.json({ received: true });
  },
];

export default router;
