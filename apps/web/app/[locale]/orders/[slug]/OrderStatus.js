'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { FiDownload, FiLink, FiCheck, FiCreditCard } from 'react-icons/fi';
import { FaTelegram, FaWhatsapp } from 'react-icons/fa6';
import { formatPrice } from '@santa/shared/plans';
import { useI18n } from '@/i18n/I18nProvider';
import { fmt } from '@/i18n/config';
import { postJSON } from '@/lib/api';

const EASE = [0.16, 1, 0.3, 1];
const STEP_INDEX = { awaiting_payment: 0, pending: 1, processing: 2, ready: 3 };

export default function OrderStatus({ initial }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [order, setOrder] = useState(initial);
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState('');
  const [paying, setPaying] = useState(false);

  useEffect(() => setUrl(window.location.origin + window.location.pathname), []);

  // Опрашиваем API, пока видео не готово
  useEffect(() => {
    if (order.status === 'ready' || order.status === 'failed') return;
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${order.slug}`, { cache: 'no-store' });
        if (res.ok) setOrder(await res.json());
      } catch {}
    }, order.status === 'awaiting_payment' ? 6000 : 3000);
    return () => clearInterval(id);
  }, [order.status, order.slug]);

  async function pay() {
    setPaying(true);
    try {
      const { checkoutUrl } = await postJSON(`/api/orders/${order.slug}/checkout`, {});
      if (/^https?:\/\//.test(checkoutUrl)) window.location.assign(checkoutUrl);
      else router.push(checkoutUrl);
    } catch {
      setPaying(false);
    }
  }

  const op = t.orderPage;
  const stage = op.stages[order.status];
  const share = encodeURIComponent(`${fmt(op.shareText, { name: order.childName })} ${url}`);
  const current = STEP_INDEX[order.status] ?? -1;

  return (
    <div className="order-status">
      <motion.p className="eyebrow eyebrow--center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {op.eyebrow}
      </motion.p>
      <motion.h1
        className="order-status__title"
        initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 1, ease: EASE }}
      >
        {fmt(op.title, { name: order.childName })} <span className="gradient-text">{op.titleEm}</span>
      </motion.h1>

      {order.status === 'ready' ? (
        <motion.div
          className="player"
          initial={{ opacity: 0, scale: 0.94, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE }}
        >
          <div className="player__frame">
            <video src={order.videoUrl} poster={order.posterUrl} controls playsInline preload="metadata" />
          </div>
          <div className="player__actions">
            <a className="btn" href={order.videoUrl} download={`${order.slug}.mp4`}>
              <FiDownload /> {op.download}
            </a>
            <button
              className="btn btn--ghost"
              onClick={async () => {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? <FiCheck /> : <FiLink />} {copied ? op.copied : op.copy}
            </button>
            <a className="icon-btn" href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(fmt(op.shareText, { name: order.childName }))}`} target="_blank" rel="noreferrer" aria-label="Telegram">
              <FaTelegram />
            </a>
            <a className="icon-btn" href={`https://wa.me/?text=${share}`} target="_blank" rel="noreferrer" aria-label="WhatsApp">
              <FaWhatsapp />
            </a>
          </div>
        </motion.div>
      ) : (
        <motion.div
          className="waiting glass"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE }}
        >
          <div className="waiting__orb" aria-hidden="true">{order.status === 'awaiting_payment' ? '✉️' : '🎁'}</div>
          <h2>{stage?.label}</h2>
          <p>{stage?.text}</p>

          {order.status !== 'failed' && (
            <ol className="waiting__steps">
              {op.steps.map((s, i) => (
                <li key={s} className={i < current ? 'is-done' : i === current ? 'is-current' : ''}>
                  <span>{i < current ? <FiCheck /> : i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          )}

          {order.status === 'awaiting_payment' ? (
            <button className="btn btn--lg" onClick={pay} disabled={paying}>
              <FiCreditCard /> {op.pay} · {formatPrice(order.amount, order.currency, locale)}
            </button>
          ) : (
            order.status !== 'failed' && <small>{op.autoRefresh}</small>
          )}
        </motion.div>
      )}
    </div>
  );
}
