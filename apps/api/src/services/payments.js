import crypto from 'node:crypto';
import { query } from '../db.js';
import { notifyQueue } from '../lib/queue.js';

/**
 * PAYMENT_PROVIDER:
 *   mock   — тестовая страница оплаты на сайте (по умолчанию, для разработки)
 *   stripe — Stripe Checkout (нужны STRIPE_SECRET_KEY и STRIPE_WEBHOOK_SECRET)
 *   none   — без оплаты: заказ сразу уходит в очередь на генерацию
 * Армянские эквайринги (Idram, Ameriabank vPOS, Telcell) подключаются так же:
 * createCheckout() возвращает ссылку на оплату, вебхук вызывает markPaid().
 */
export const provider = () => (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase();

const webUrl = () => (process.env.WEB_URL || 'http://localhost:3000').replace(/\/$/, '');

export async function createCheckout(order) {
  if (provider() === 'stripe') {
    const params = new URLSearchParams({
      mode: 'payment',
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': order.currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': String(order.amount * 100),
      'line_items[0][price_data][product_data][name]': `Santa video — ${order.child_name}`,
      client_reference_id: order.slug,
      'metadata[slug]': order.slug,
      success_url: `${webUrl()}/${order.locale}/orders/${order.slug}?paid=1`,
      cancel_url: `${webUrl()}/${order.locale}/orders/${order.slug}`,
      locale: ['ru', 'en'].includes(order.locale) ? order.locale : 'auto',
    });
    if (order.email) params.set('customer_email', order.email);

    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'stripe_error');
    return { url: data.url };
  }

  // mock: страница /checkout на нашем сайте
  return { url: `/${order.locale}/checkout/${order.slug}` };
}

/** Заказ оплачен → ставим в очередь на генерацию */
export async function markPaid(slug, paymentId) {
  const { rows } = await query(
    `UPDATE orders SET status = 'pending', paid_at = now(), payment_id = $2, updated_at = now()
      WHERE slug = $1 AND status = 'awaiting_payment' RETURNING *`,
    [slug, paymentId]
  );
  if (rows[0]) notifyQueue();
  return rows[0] || null;
}

/** Проверка подписи вебхука Stripe без SDK */
export function verifyStripeSignature(rawBody, header, secret, toleranceSec = 300) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(
    header.split(',').map((kv) => {
      const i = kv.indexOf('=');
      return [kv.slice(0, i).trim(), kv.slice(i + 1)];
    })
  );
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex');
  const v1 = header
    .split(',')
    .filter((kv) => kv.trim().startsWith('v1='))
    .map((kv) => kv.trim().slice(3));
  return v1.some(
    (sig) => sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  );
}
