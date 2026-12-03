'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { FiCreditCard, FiInfo } from 'react-icons/fi';
import { formatPrice } from '@santa/shared/plans';
import { useI18n } from '@/i18n/I18nProvider';
import { fmt } from '@/i18n/config';
import { postJSON } from '@/lib/api';

export default function MockCheckout({ order }) {
  const { t, locale } = useI18n();
  const c = t.checkout;
  const router = useRouter();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const orderUrl = `/${locale}/orders/${order.slug}`;

  async function pay() {
    setPaying(true);
    setError('');
    try {
      await postJSON(`/api/payments/mock/${order.slug}/confirm`, {});
      router.push(orderUrl);
    } catch (e) {
      if (e.message === 'not_awaiting_payment') router.push(orderUrl);
      else setError(e.message);
      setPaying(false);
    }
  }

  const rows = [
    [c.plan, t.pricing.plans[order.plan]?.name],
    [c.language, t.languages[order.locale]],
  ];

  return (
    <motion.div
      className="checkout glass"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <p className="eyebrow">{c.title}</p>
      <h1>{fmt(c.lead, { name: order.childName })}</h1>

      {order.status !== 'awaiting_payment' ? (
        <>
          <p className="checkout__paid">{c.paid}</p>
          <Link href={orderUrl} className="btn btn--block">→</Link>
        </>
      ) : (
        <>
          <dl className="checkout__rows">
            {rows.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
            <div className="checkout__total"><dt>{c.total}</dt><dd>{formatPrice(order.amount, order.currency, locale)}</dd></div>
          </dl>

          <div className="fake-card" aria-hidden="true">
            <span>•••• •••• •••• 4242</span>
            <span>12/30 · CVC •••</span>
          </div>

          {error && <p className="form__fail">{error}</p>}
          <button className="btn btn--block btn--lg" onClick={pay} disabled={paying}>
            <FiCreditCard /> {paying ? c.paying : `${c.pay} ${formatPrice(order.amount, order.currency, locale)}`}
          </button>
          <p className="checkout__note"><FiInfo /> {c.testNote}</p>
          <Link href={orderUrl} className="checkout__back">{c.back}</Link>
        </>
      )}
    </motion.div>
  );
}
