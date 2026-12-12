// Thin client for Shipmozo's shipping API.
// Spec: "API Setup Guide.pdf" (Shipmozo API Integration Guide), base URL below.
const BASE_URL = 'https://shipping-api.com/app/api/v1';

function headers() {
  const publicKey = process.env.SHIPMOZO_PUBLIC_KEY;
  const privateKey = process.env.SHIPMOZO_PRIVATE_KEY;
  if (!publicKey || !privateKey) throw new Error('SHIPMOZO_PUBLIC_KEY / SHIPMOZO_PRIVATE_KEY are not set');
  return {
    'public-key': publicKey,
    'private-key': privateKey,
    'Content-Type': 'application/json',
  };
}

// Shipmozo returns HTTP 200 even on business failures — result: "1"/"0" is the real signal
// (per their docs, §3 "Do not rely on HTTP status alone").
async function call(method, path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: headers(),
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (json.result !== '1') {
    const err = new Error(json.message || `Shipmozo ${path} failed`);
    err.shipmozo = json;
    throw err;
  }
  return json.data;
}

const post = (path, body) => call('POST', path, body);
const get = (path) => call('GET', path);

module.exports = { post, get, BASE_URL };
