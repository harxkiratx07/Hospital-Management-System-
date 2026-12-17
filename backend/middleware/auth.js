const crypto = require('crypto');
const { query } = require('../config/db');
const { HttpError, wrap } = require('./errors');

const COOKIE = 'hms_session';
const SESSION_HOURS = Number(process.env.SESSION_HOURS || 8);
const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');

const cookieOptions = () => ({
  httpOnly: true,                               // JavaScript in the page can never read it
  sameSite: 'lax',                              // not sent on cross-site POST/PUT/DELETE
  secure: process.env.COOKIE_SECURE === 'true', // true when served over HTTPS
  path: '/',
  maxAge: SESSION_HOURS * 3600 * 1000
});

async function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  // Only a hash of the token is stored, so a leaked database cannot be used to hijack sessions.
  await query('INSERT INTO sessions (session_id, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR))',
    [sha256(token), userId, SESSION_HOURS]);
  res.cookie(COOKIE, token, cookieOptions());
}

async function destroySession(req, res) {
  const token = req.cookies && req.cookies[COOKIE];
  if (token) await query('DELETE FROM sessions WHERE session_id = ?', [sha256(token)]);
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE, opts);
}

/* Loads the logged-in user from the session cookie. Never trusts anything sent by the browser
   except the random token. req.user = { userId, email, role, patientId?, doctorId?, name } */
const authenticate = wrap(async (req, res, next) => {
  const token = req.cookies && req.cookies[COOKIE];
  if (!token || typeof token !== 'string' || token.length !== 64) throw new HttpError(401, 'Please log in to continue.');
  const rows = await query(
    `SELECT u.user_id, u.email, u.role, u.is_active,
            p.patient_id, p.patient_name, d.doctor_id, d.doctor_name
       FROM sessions s
       JOIN users u ON u.user_id = s.user_id
       LEFT JOIN patients p ON p.user_id = u.user_id
       LEFT JOIN doctors  d ON d.user_id = u.user_id
      WHERE s.session_id = ? AND s.expires_at > NOW()`, [sha256(token)]);
  const u = rows[0];
  if (!u || !u.is_active) {
    res.clearCookie(COOKIE, { path: '/' });
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }
  req.user = {
    userId: u.user_id, email: u.email, role: u.role,
    patientId: u.patient_id || null, doctorId: u.doctor_id || null,
    name: u.patient_name || u.doctor_name || 'Administrator'
  };
  next();
});

// Role gate. Always used AFTER authenticate on every protected router.
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(new HttpError(401, 'Please log in to continue.'));
  if (!roles.includes(req.user.role)) return next(new HttpError(403, 'You do not have permission to access this resource.'));
  next();
};

// CSRF defence in depth: browsers always send Origin on cross-site writes.
function originCheck(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin) {
    let host;
    try { host = new URL(origin).host; } catch { return next(new HttpError(403, 'Blocked request origin.')); }
    const allowed = [req.headers.host];
    if (process.env.CLIENT_ORIGIN) { try { allowed.push(new URL(process.env.CLIENT_ORIGIN).host); } catch { /* ignore */ } }
    if (!allowed.includes(host)) return next(new HttpError(403, 'Blocked request origin.'));
  }
  next();
}

// Simple in-memory brute-force limiter (per key).
function rateLimiter({ windowMs, max, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const key = req.ip + '|' + String((req.body && req.body.email) || '').toLowerCase();
    const now = Date.now();
    const rec = (hits.get(key) || []).filter(t => now - t < windowMs);
    if (rec.length >= max) return next(new HttpError(429, message));
    rec.push(now);
    hits.set(key, rec);
    if (hits.size > 5000) hits.clear();
    next();
  };
}

module.exports = { authenticate, requireRole, originCheck, rateLimiter, createSession, destroySession, COOKIE };
