// Loads backend/.env (KEY=VALUE per line) into process.env without extra dependencies.
const fs = require('fs');
const path = require('path');

try {
  const raw = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
  raw.split(/\r?\n/).forEach(line => {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) return;
    const value = m[2].replace(/^['"]|['"]$/g, '');
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  });
} catch { /* .env is optional */ }

module.exports = {
  // UPI QR details shown to patients (edit in backend/.env)
  upi: {
    vpa: process.env.UPI_VPA || '9515193331@ybl',
    payeeName: process.env.UPI_PAYEE_NAME || 'Satya Multi-Speciality Hospital',
    bankName: process.env.UPI_BANK_NAME || 'State Bank of India',
    // Merchant category code (hospital = 8062). Set ONLY if UPI_VPA is a real merchant/business UPI ID.
    mcc: process.env.UPI_MCC || ''
  },
  // Admin dashboard (admin.html) credentials - set both in backend/.env
  admin: {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin123',
    isDefault: !process.env.ADMIN_PASSWORD
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    apiBase: process.env.RAZORPAY_API_BASE || 'https://api.razorpay.com'
  }
};
