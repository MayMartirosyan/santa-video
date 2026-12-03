/** Запрос из браузера: идёт на /api того же домена, Next проксирует в Express */
export async function postJSON(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'request_failed');
    err.issues = data.issues || {};
    err.status = res.status;
    throw err;
  }
  return data;
}

/** Запрос из серверного компонента: напрямую в Express */
export async function getOrder(slug) {
  const base = process.env.API_URL || 'http://localhost:4000';
  const res = await fetch(`${base}/api/orders/${encodeURIComponent(slug)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}
