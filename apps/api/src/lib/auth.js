import crypto from 'node:crypto';

// Простая авторизация админки: пароль из .env → подписанный HMAC-токен на 7 дней.
const secret = () => process.env.ADMIN_SECRET || `santa:${process.env.ADMIN_PASSWORD || ''}`;
const TTL = 7 * 24 * 60 * 60 * 1000;

export function checkPassword(input) {
  const expected = Buffer.from(process.env.ADMIN_PASSWORD || '');
  const given = Buffer.from(String(input || ''));
  return expected.length > 0 && given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

export function signToken() {
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: Date.now() + TTL })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now();
  } catch {
    return false;
  }
}

export function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!process.env.ADMIN_PASSWORD) return res.status(503).json({ error: 'admin_disabled' });
  if (!verifyToken(token)) return res.status(401).json({ error: 'unauthorized' });
  next();
}
