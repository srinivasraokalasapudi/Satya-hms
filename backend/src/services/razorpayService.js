// Razorpay (card / UPI / netbanking) helpers: create an order and verify the payment signature.
const crypto = require('crypto');
const http = require('http');
const https = require('https');
const { razorpay } = require('../config');

const isConfigured = () => Boolean(razorpay.keyId && razorpay.keySecret);

// POST https://api.razorpay.com/v1/orders  (Basic auth = key_id:key_secret)
function createOrder({ amountPaise, receipt, notes }) {
  return new Promise((resolve, reject) => {
    const url = new URL('/v1/orders', razorpay.apiBase);
    const payload = JSON.stringify({ amount: amountPaise, currency: 'INR', receipt, notes });
    const lib = url.protocol === 'http:' ? http : https;

    const req = lib.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        Authorization: 'Basic ' + Buffer.from(`${razorpay.keyId}:${razorpay.keySecret}`).toString('base64')
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => (body += chunk));
      res.on('end', () => {
        let data = {};
        try { data = JSON.parse(body); } catch { /* ignore */ }
        if (res.statusCode >= 200 && res.statusCode < 300) return resolve(data);
        reject(new Error(data?.error?.description || `Razorpay order failed (${res.statusCode})`));
      });
    });
    req.on('error', err => reject(new Error('Could not reach Razorpay: ' + err.message)));
    req.setTimeout(15000, () => req.destroy(new Error('Razorpay request timed out')));
    req.write(payload);
    req.end();
  });
}

// Razorpay signs "order_id|payment_id" with HMAC-SHA256 using the key secret.
function verifySignature({ orderId, paymentId, signature }) {
  if (!orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { isConfigured, createOrder, verifySignature, keyId: () => razorpay.keyId };
