// /api/referral-payout?token=… — the referral payout bank details form talks to vero-backend
// through here, so the browser never needs the backend's origin or a CORS rule.
// GET → whether the link can still take details. POST { accountHolderName, sortCode, accountNumber }.
// Never cached, never logged: the body is bank details.

const TIMEOUT_MS = 8000;
const TOKEN = /^[A-Za-z0-9_-]{20,100}$/;

const send = (res, status, body) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex');
  return res.status(status).send(JSON.stringify(body));
};

export default async function handler(req, res) {
  const token = String(req.query.token || '');
  if (!TOKEN.test(token)) return send(res, 200, { state: 'INVALID' });
  if (req.method !== 'GET' && req.method !== 'POST') return send(res, 405, { message: 'Method not allowed.' });

  const base = (process.env.VERO_API_BASE_URL || '').replace(/\/+$/, '');
  if (!base) return send(res, 503, { message: "We can't take bank details right now. Please try again later." });

  let payload;
  if (req.method === 'POST') {
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    payload = JSON.stringify({
      accountHolderName: String(b.accountHolderName || '').slice(0, 70),
      sortCode: String(b.sortCode || '').slice(0, 12),
      accountNumber: String(b.accountNumber || '').slice(0, 16),
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const upstream = await fetch(`${base}/referral-payouts/form/${encodeURIComponent(token)}`, {
      method: req.method,
      signal: controller.signal,
      headers: { Accept: 'application/json', ...(payload ? { 'Content-Type': 'application/json' } : {}) },
      body: payload,
    });
    const body = await upstream.json().catch(() => ({}));
    if (upstream.ok) return send(res, 200, body?.message ?? {});
    // The backend's message is already written for the person filling in the form.
    const message = Array.isArray(body?.message) ? 'Check your details and try again.' : body?.message;
    return send(res, upstream.status, { message: message || 'Something went wrong. Please try again.' });
  } catch {
    return send(res, 503, { message: "We can't reach Vero right now. Please try again in a minute." });
  } finally {
    clearTimeout(timer);
  }
}
