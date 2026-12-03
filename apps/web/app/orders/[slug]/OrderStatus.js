'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiDownload, FiLink, FiCheck } from 'react-icons/fi';
import { FaTelegram, FaWhatsapp } from 'react-icons/fa6';

const STAGES = {
  pending: { label: 'Письмо получено', text: 'Дед Мороз читает ваше письмо…', step: 1 },
  processing: { label: 'Идёт запись', text: 'Дед Мороз записывает видео. Обычно это пара минут.', step: 2 },
  ready: { label: 'Готово', text: '', step: 3 },
  failed: { label: 'Ошибка', text: 'Олени сбились с пути. Мы уже чиним — напишите нам, если видео не появится.', step: 0 },
};

export default function OrderStatus({ initial }) {
  const [order, setOrder] = useState(initial);
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState('');

  useEffect(() => setUrl(window.location.href), []);

  // Опрашиваем API, пока видео не готово
  useEffect(() => {
    if (order.status === 'ready' || order.status === 'failed') return;
    const t = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${order.slug}`, { cache: 'no-store' });
        if (res.ok) setOrder(await res.json());
      } catch {}
    }, 3000);
    return () => clearInterval(t);
  }, [order.status, order.slug]);

  const stage = STAGES[order.status] || STAGES.pending;
  const share = encodeURIComponent(`${order.childName}, тебе видео от Деда Мороза! 🎅 ${url}`);

  return (
    <div className="order-status">
      <motion.p className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        Персональное поздравление
      </motion.p>
      <motion.h1
        className="order-status__title"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      >
        {order.childName}, <em>это тебе!</em>
      </motion.h1>

      {order.status === 'ready' ? (
        <motion.div
          className="player"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <video src={order.videoUrl} poster={order.posterUrl} controls playsInline preload="metadata" />
          <div className="player__actions">
            <a className="btn" href={order.videoUrl} download={`${order.slug}.mp4`}>
              <FiDownload /> Скачать
            </a>
            <button
              className="btn btn--ghost"
              onClick={async () => {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? <FiCheck /> : <FiLink />} {copied ? 'Скопировано' : 'Ссылка'}
            </button>
            <a className="icon-btn" href={`https://t.me/share/url?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" aria-label="Telegram">
              <FaTelegram />
            </a>
            <a className="icon-btn" href={`https://wa.me/?text=${share}`} target="_blank" rel="noreferrer" aria-label="WhatsApp">
              <FaWhatsapp />
            </a>
          </div>
        </motion.div>
      ) : (
        <div className="waiting card">
          <div className="waiting__orb" aria-hidden="true">🎁</div>
          <h2>{stage.label}</h2>
          <p>{stage.text}</p>
          {order.status !== 'failed' && (
            <ol className="waiting__steps">
              {['Письмо', 'Запись', 'Готово'].map((s, i) => (
                <li key={s} className={stage.step > i ? 'is-done' : stage.step === i + 1 ? 'is-current' : ''}>
                  {s}
                </li>
              ))}
            </ol>
          )}
          <small>Страницу можно не обновлять — видео появится само.</small>
        </div>
      )}
    </div>
  );
}
