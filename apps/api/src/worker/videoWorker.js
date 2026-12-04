import path from 'node:path';
import { pool, query } from '../db.js';
import { generateVideo, resolveMode } from '../services/videoGenerator.js';

const resolveModeSafe = () => {
  try {
    return resolveMode();
  } catch (e) {
    return `error: ${e.message}`;
  }
};

const MAX_ATTEMPTS = 3;

/**
 * Простая очередь на PostgreSQL: берём один заказ через FOR UPDATE SKIP LOCKED,
 * поэтому можно запускать несколько воркеров (даже на разных серверах) без дублей.
 */
async function claimNext() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT * FROM orders
        WHERE status = 'pending' AND attempts < $1
        ORDER BY (plan = 'premium') DESC, created_at  -- тариф «Чудо» — без очереди
        FOR UPDATE SKIP LOCKED
        LIMIT 1`,
      [MAX_ATTEMPTS]
    );
    const order = rows[0];
    if (order) {
      await client.query(
        `UPDATE orders SET status = 'processing', attempts = attempts + 1, updated_at = now()
          WHERE id = $1`,
        [order.id]
      );
    }
    await client.query('COMMIT');
    return order;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

async function processOne(mediaDir) {
  const order = await claimNext();
  if (!order) return false;

  console.log(`🎬 generating video for #${order.id} (${order.slug})`);
  try {
    const r = await generateVideo(order, path.join(mediaDir, order.slug), {
      log: (m) => console.log(`   #${order.id} ${m}`),
    });
    // ?v= — чтобы после перегенерации браузер не показывал старое видео из кэша
    const v = Date.now().toString(36);
    await query(
      `UPDATE orders SET status = 'ready', video_url = $2, poster_url = $3, error = NULL,
              script = $4, video_mode = $5, video_duration = $6, updated_at = now()
        WHERE id = $1`,
      [order.id, `/media/${order.slug}/video.mp4?v=${v}`, `/media/${order.slug}/poster.jpg?v=${v}`,
       r.script, r.mode, r.duration]
    );
    console.log(`✅ ready: /orders/${order.slug}`);
  } catch (e) {
    console.error(`❌ order #${order.id} failed`, e.message);
    const failed = order.attempts + 1 >= MAX_ATTEMPTS;
    await query(
      `UPDATE orders SET status = $2, error = $3, updated_at = now() WHERE id = $1`,
      [order.id, failed ? 'failed' : 'pending', e.message.slice(0, 2000)]
    );
  }
  return true;
}

export function startWorker({ mediaDir }) {
  const interval = Number(process.env.WORKER_INTERVAL_MS || 4000);
  // ИИ-видео делается 1–5 минут — обрабатываем несколько заказов одновременно
  const concurrency = Math.max(1, Number(process.env.WORKER_CONCURRENCY || 2));
  let busy = false;

  // заказы, «зависшие» в processing после рестарта, возвращаем в очередь
  query(
    `UPDATE orders SET status = 'pending'
      WHERE status = 'processing' AND updated_at < now() - interval '30 minutes'`
  ).catch(() => {});

  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      const lane = async () => {
        while (await processOne(mediaDir)) {}
      };
      await Promise.all(Array.from({ length: concurrency }, lane));
    } catch (e) {
      console.error('worker error', e.message);
    } finally {
      busy = false;
    }
  };

  const timer = setInterval(tick, interval);
  tick();
  console.log(`👷 video worker started (every ${interval} ms, ${concurrency} at a time, mode: ${resolveModeSafe()})`);
  return { tick, stop: () => clearInterval(timer) };
}
