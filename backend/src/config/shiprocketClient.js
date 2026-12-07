// Thin client for calling OUT to Shiprocket (Fastrr) Checkout's own APIs — the reverse
// direction of shiprocketController.js, which handles Shiprocket calling IN to us.
// Spec: https://documenter.getpostman.com/view/25617008/2sB34bL3ig (Checkout APIs section)
const crypto = require('crypto');

const BASE_URL = process.env.SHIPROCKET_CHECKOUT_BASE_URL || 'https://checkout-api.shiprocket.com';

function sign(bodyString) {
  const secret = process.env.SHIPROCKET_CHECKOUT_API_SECRET;
  if (!secret) throw new Error('SHIPROCKET_CHECKOUT_API_SECRET is not set');
  return crypto.createHmac('sha256', secret).update(bodyString).digest('base64');
}

// POST to a Shiprocket Checkout API endpoint with the required X-Api-Key / X-Api-HMAC-SHA256
// auth headers. `path` is relative to BASE_URL, e.g. '/api/v1/access-token/checkout'.
async function post(path, body) {
  const apiKey = process.env.SHIPROCKET_CHECKOUT_API_KEY;
  if (!apiKey) throw new Error('SHIPROCKET_CHECKOUT_API_KEY is not set');

  const bodyString = JSON.stringify(body);
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': apiKey,
      'X-Api-HMAC-SHA256': sign(bodyString),
    },
    body: bodyString,
  });

  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }

  if (!res.ok || json.ok === false) {
    const err = new Error(json.error?.message || json.message || `Shiprocket API ${path} failed (${res.status})`);
    err.status = res.status;
    err.body = json;
    throw err;
  }
  return json;
}

module.exports = { post, sign, BASE_URL };
