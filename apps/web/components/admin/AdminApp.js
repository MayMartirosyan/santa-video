'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FiLogOut, FiPlay, FiRefreshCw, FiTrash2, FiExternalLink, FiCopy, FiCheck,
  FiSearch, FiDollarSign, FiZap, FiMessageSquare, FiFilm,
} from 'react-icons/fi';
import { PLAN_IDS, formatPrice } from '@santa/shared/plans';
import LogoMark from '../LogoMark';

const TOKEN_KEY = 'santa_admin_token';

const STATUS = {
  awaiting_payment: { label: 'Ждёт оплаты', cls: 'amber' },
  pending: { label: 'В очереди', cls: 'blue' },
  processing: { label: 'Генерируется', cls: 'violet' },
  ready: { label: 'Готово', cls: 'green' },
  failed: { label: 'Ошибка', cls: 'red' },
};
const FLAGS = { hy: '🇦🇲', ru: '🇷🇺', en: '🇬🇧' };
const MODES = { ai: 'ИИ-видео', voice: 'Голос + фото', titles: 'Титры' };
const PLAN_NAMES = { classic: 'Классика', magic: 'Волшебство', premium: 'Чудо' };

/* ---------------- API ---------------- */
function useApi(token, onUnauthorized) {
  return useCallback(
    async (path, { method = 'GET', body } = {}) => {
      const res = await fetch(`/api/admin${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
      });
      if (res.status === 401) {
        onUnauthorized();
        throw new Error('unauthorized');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const e = new Error(data.error || 'error');
        e.issues = data.issues;
        throw e;
      }
      return data;
    },
    [token, onUnauthorized]
  );
}

/* ---------------- вход ---------------- */
function Login({ onLogin }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return onLogin(data.token);
      setError(
        data.error === 'admin_disabled'
          ? 'Админка выключена: задайте ADMIN_PASSWORD в apps/api/.env и перезапустите API'
          : res.status === 429
            ? 'Слишком много попыток, подождите 15 минут'
            : 'Неверный пароль'
      );
    } catch {
      setError('API недоступен. Запущен ли сервер на :4000?');
    }
    setLoading(false);
  }

  return (
    <div className="login">
      <form className="card login__card" onSubmit={submit}>
        <div className="brand"><LogoMark size={28} className="brand__mark" />Santa<b>Video</b> <em>admin</em></div>
        <label className="field">
          <span>Пароль</span>
          <input type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} placeholder="ADMIN_PASSWORD из .env" />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn--primary" disabled={loading || !password}>{loading ? 'Входим…' : 'Войти'}</button>
      </form>
    </div>
  );
}

/* ---------------- «видео в один клик» ---------------- */
function QuickCreate({ api, onCreated }) {
  const empty = { childName: '', childAge: '', achievements: '', wishes: '', email: '', locale: 'hy', plan: 'magic' };
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const order = await api('/orders', {
        method: 'POST',
        body: { ...form, childAge: form.childAge ? Number(form.childAge) : null },
      });
      setForm((f) => ({ ...empty, locale: f.locale, plan: f.plan }));
      onCreated(order);
    } catch (err) {
      setError(err.issues ? 'Проверьте поля: ' + Object.keys(err.issues).join(', ') : 'Не удалось создать заказ');
    }
    setLoading(false);
  }

  return (
    <form className="card quick" onSubmit={submit}>
      <div className="card__head">
        <h2><FiZap /> Видео в один клик</h2>
        <p>Заказ создаётся уже оплаченным и сразу уходит на генерацию</p>
      </div>
      <div className="quick__grid">
        <label className="field field--wide">
          <span>Имя ребёнка *</span>
          <input value={form.childName} onChange={set('childName')} placeholder="Арсен / Արսեն / Emma" required minLength={2} />
        </label>
        <label className="field">
          <span>Язык видео</span>
          <select value={form.locale} onChange={set('locale')}>
            <option value="hy">🇦🇲 Հայերեն</option>
            <option value="ru">🇷🇺 Русский</option>
            <option value="en">🇬🇧 English</option>
          </select>
        </label>
        <label className="field">
          <span>Тариф</span>
          <select value={form.plan} onChange={set('plan')}>
            {PLAN_IDS.map((p) => <option key={p} value={p}>{PLAN_NAMES[p]}</option>)}
          </select>
        </label>
        <label className="field field--wide">
          <span>Достижения</span>
          <input value={form.achievements} onChange={set('achievements')} placeholder="научился кататься на велосипеде" />
        </label>
        <label className="field field--wide">
          <span>Желание</span>
          <input value={form.wishes} onChange={set('wishes')} placeholder="большой конструктор" />
        </label>
        <label className="field">
          <span>Возраст</span>
          <input type="number" min={0} max={18} value={form.childAge} onChange={set('childAge')} />
        </label>
        <label className="field">
          <span>E-mail (необязательно)</span>
          <input type="email" value={form.email} onChange={set('email')} />
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      <button className="btn btn--primary btn--lg" disabled={loading || form.childName.trim().length < 2}>
        <FiFilm /> {loading ? 'Создаём…' : 'Сделать видео'}
      </button>
    </form>
  );
}

/* ---------------- строка таблицы ---------------- */
function OrderRow({ o, api, reload, flash }) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const pageUrl = `/${o.locale}/orders/${o.slug}`;
  const st = STATUS[o.status] || { label: o.status, cls: 'gray' };

  const act = async (fn, msg) => {
    setBusy(true);
    try {
      await fn();
      flash(msg);
      await reload();
    } catch (e) {
      flash(`Ошибка: ${e.message}`, true);
    }
    setBusy(false);
  };

  return (
    <tr>
      <td className="muted nowrap">
        {new Date(o.created_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
      </td>
      <td>
        <div className="child">
          <span className="flag">{FLAGS[o.locale]}</span>
          <div>
            <b>{o.child_name}</b>{o.child_age != null && <span className="muted"> · {o.child_age}</span>}
            <a className="slug" href={pageUrl} target="_blank" rel="noreferrer">/{o.slug}</a>
          </div>
        </div>
      </td>
      <td className="muted">
        {o.email || '—'}
        {o.parent_name && <div className="tiny">{o.parent_name}</div>}
      </td>
      <td>
        {PLAN_NAMES[o.plan]}
        <div className="tiny muted">{o.source === 'admin' ? 'из админки' : formatPrice(o.amount, o.currency, o.locale)}</div>
      </td>
      <td>
        <span className={`pill pill--${st.cls}`}>
          {o.status === 'processing' && <FiRefreshCw className="spin" />} {st.label}
        </span>
        {o.video_mode && (
          <div className="tiny muted">
            {MODES[o.video_mode] || o.video_mode}
            {o.video_duration ? ` · ${Math.round(o.video_duration)} с` : ''}
          </div>
        )}
        {o.error && <div className="tiny err" title={o.error}>{o.error.slice(0, 60)}…</div>}
        {o.script && (
          <details className="script">
            <summary>Текст речи</summary>
            <p>{o.script}</p>
          </details>
        )}
      </td>
      <td>
        <div className="actions">
          {o.status === 'awaiting_payment' && (
            <button className="icon" title="Отметить оплаченным" disabled={busy} onClick={() => act(() => api(`/orders/${o.id}/mark-paid`, { method: 'POST' }), 'Оплачен — видео в очереди')}>
              <FiDollarSign />
            </button>
          )}
          {o.status !== 'processing' && (
            <button
              className="icon icon--accent"
              title={o.status === 'ready' ? 'Перегенерировать' : 'Сгенерировать сейчас'}
              disabled={busy}
              onClick={() => act(() => api(`/orders/${o.id}/generate`, { method: 'POST' }), 'Поставлено в очередь')}
            >
              {o.status === 'ready' || o.status === 'failed' ? <FiRefreshCw /> : <FiPlay />}
            </button>
          )}
          <a className="icon" href={pageUrl} target="_blank" rel="noreferrer" title="Открыть страницу"><FiExternalLink /></a>
          <button
            className="icon"
            title="Скопировать ссылку"
            onClick={async () => {
              await navigator.clipboard.writeText(window.location.origin + pageUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <FiCheck /> : <FiCopy />}
          </button>
          <button
            className="icon icon--danger"
            title="Удалить"
            disabled={busy}
            onClick={() => confirm(`Удалить заказ «${o.child_name}» вместе с видео?`) && act(() => api(`/orders/${o.id}`, { method: 'DELETE' }), 'Удалено')}
          >
            <FiTrash2 />
          </button>
        </div>
      </td>
    </tr>
  );
}

/* ---------------- дашборд ---------------- */
function Dashboard({ token, onLogout }) {
  const api = useApi(token, onLogout);
  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [toast, setToast] = useState(null);

  const flash = (text, error = false) => {
    setToast({ text, error });
    setTimeout(() => setToast(null), 3500);
  };

  const reload = useCallback(async () => {
    const params = new URLSearchParams({ status, q });
    const [s, o] = await Promise.all([api('/stats'), api(`/orders?${params}`)]);
    setStats(s);
    setOrders(o);
  }, [api, status, q]);

  useEffect(() => {
    const id = setTimeout(() => reload().catch(() => {}), q ? 300 : 0);
    return () => clearTimeout(id);
  }, [reload, q]);

  // пока что-то генерируется — обновляем таблицу каждые 3 секунды
  const active = useMemo(() => orders.some((o) => o.status === 'pending' || o.status === 'processing'), [orders]);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => reload().catch(() => {}), 3000);
    return () => clearInterval(id);
  }, [active, reload]);

  useEffect(() => {
    if (tab === 'feedback') api('/feedback').then(setFeedback).catch(() => {});
  }, [tab, api]);

  const revenue = stats?.revenue && Object.entries(stats.revenue);

  return (
    <div className="admin">
      <header className="topbar">
        <div className="brand"><LogoMark size={28} className="brand__mark" />Santa<b>Video</b> <em>admin</em></div>
        <nav className="tabs">
          <button className={tab === 'orders' ? 'is-active' : ''} onClick={() => setTab('orders')}><FiFilm /> Заказы</button>
          <button className={tab === 'feedback' ? 'is-active' : ''} onClick={() => setTab('feedback')}><FiMessageSquare /> Обратная связь</button>
        </nav>
        <div className="topbar__right">
          <a href="/" target="_blank" rel="noreferrer" className="btn btn--ghost">Сайт <FiExternalLink /></a>
          <button className="btn btn--ghost" onClick={onLogout}><FiLogOut /> Выйти</button>
        </div>
      </header>

      <main className="admin__main">
        {tab === 'orders' ? (
          <>
            <section className="stats">
              {[
                ['Всего', stats?.total],
                ['Сегодня', stats?.today],
                ['Ждут оплаты', stats?.awaiting_payment, 'amber'],
                ['В очереди', stats?.in_queue, 'blue'],
                ['Готово', stats?.ready, 'green'],
                ['Ошибки', stats?.failed, 'red'],
              ].map(([label, value, cls]) => (
                <div key={label} className={`stat ${cls ? `stat--${cls}` : ''}`}>
                  <span>{label}</span>
                  <b>{value ?? '—'}</b>
                </div>
              ))}
              <div className="stat stat--wide">
                <span>Выручка (оплаты с сайта)</span>
                <b>{revenue?.length ? revenue.map(([c, v]) => formatPrice(v, c, 'ru')).join(' · ') : '—'}</b>
              </div>
            </section>

            <div className="admin__grid">
              <QuickCreate
                api={api}
                onCreated={(o) => {
                  flash(`🎬 «${o.child_name}» поставлен в очередь`);
                  setStatus('all');
                  reload();
                }}
              />

              <section className="card orders">
                <div className="card__head card__head--row">
                  <h2>Заказы</h2>
                  <div className="filters">
                    <div className="search">
                      <FiSearch />
                      <input placeholder="Имя, slug, e-mail" value={q} onChange={(e) => setQ(e.target.value)} />
                    </div>
                    <div className="chips">
                      {['all', ...Object.keys(STATUS)].map((s) => (
                        <button key={s} className={status === s ? 'is-active' : ''} onClick={() => setStatus(s)}>
                          {s === 'all' ? 'Все' : STATUS[s].label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Дата</th><th>Ребёнок</th><th>Контакт</th><th>Тариф</th><th>Статус</th><th /></tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => <OrderRow key={o.id} o={o} api={api} reload={reload} flash={flash} />)}
                      {!orders.length && (
                        <tr><td colSpan={6} className="empty">Заказов пока нет. Создайте первое видео слева 👈</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </>
        ) : (
          <section className="card">
            <div className="card__head"><h2>Обратная связь</h2></div>
            <div className="feedback">
              {feedback.map((f) => (
                <article key={f.id} className="feedback__item">
                  <header>
                    <b>{f.name}</b> <a href={`mailto:${f.email}`}>{f.email}</a>
                    <span className="muted">{new Date(f.created_at).toLocaleString('ru-RU')}</span>
                  </header>
                  <p>{f.message}</p>
                </article>
              ))}
              {!feedback.length && <p className="empty">Сообщений пока нет</p>}
            </div>
          </section>
        )}
      </main>

      {toast && <div className={`toast ${toast.error ? 'toast--error' : ''}`}>{toast.text}</div>}
    </div>
  );
}

export default function AdminApp() {
  const [token, setToken] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setToken(localStorage.getItem(TOKEN_KEY));
    } catch {}
    setReady(true);
  }, []);

  const login = (t) => {
    try { localStorage.setItem(TOKEN_KEY, t); } catch {}
    setToken(t);
  };
  const logout = useCallback(() => {
    try { localStorage.removeItem(TOKEN_KEY); } catch {}
    setToken(null);
  }, []);

  if (!ready) return null;
  return token ? <Dashboard token={token} onLogout={logout} /> : <Login onLogin={login} />;
}
