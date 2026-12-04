import fs from 'node:fs/promises';
import path from 'node:path';

/** Клиент очереди fal.ai без SDK: submit → ждём COMPLETED → забираем результат */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };

export const falConfigured = () => Boolean(process.env.FAL_KEY);

/** Локальный файл → data URI (fal принимает их вместо URL) */
export async function toDataUri(file) {
  const mime = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const b64 = (await fs.readFile(file)).toString('base64');
  return `data:${mime};base64,${b64}`;
}

export async function falRun(model, input, { timeoutMs = 20 * 60 * 1000, pollMs = Number(process.env.FAL_POLL_MS || 4000), log = () => {} } = {}) {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error('FAL_KEY is not set');
  const headers = { Authorization: `Key ${key}`, 'Content-Type': 'application/json' };
  const base = (process.env.FAL_QUEUE_URL || 'https://queue.fal.run').replace(/\/$/, '');

  const submit = await fetch(`${base}/${model}`, { method: 'POST', headers, body: JSON.stringify(input) });
  const job = await submit.json().catch(() => ({}));
  if (!submit.ok || !job.status_url) {
    throw new Error(`fal submit ${model} → ${submit.status}: ${JSON.stringify(job).slice(0, 500)}`);
  }

  const started = Date.now();
  let last = '';
  for (;;) {
    await sleep(pollMs);
    const res = await fetch(job.status_url, { headers });
    const st = await res.json().catch(() => ({}));
    if (st.status !== last) {
      last = st.status;
      log(`fal ${model}: ${st.status}${st.queue_position != null ? ` (queue ${st.queue_position})` : ''}`);
    }
    if (st.status === 'COMPLETED') break;
    if (Date.now() - started > timeoutMs) {
      fetch(job.cancel_url, { method: 'PUT', headers }).catch(() => {});
      throw new Error(`fal ${model}: timeout after ${Math.round(timeoutMs / 60000)} min`);
    }
  }

  // ошибка генерации тоже приходит со статусом COMPLETED — проверяем ответ
  const res = await fetch(job.response_url, { headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.detail || data.error) {
    throw new Error(`fal ${model} failed (${res.status}): ${JSON.stringify(data.detail || data.error || data).slice(0, 600)}`);
  }
  return data;
}

export async function download(url, outPath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status}: ${url}`);
  await fs.writeFile(outPath, Buffer.from(await res.arrayBuffer()));
  return outPath;
}
