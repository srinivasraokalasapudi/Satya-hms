require('./src/config'); // loads .env
const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);          // behind Render's proxy: real client IP for the login rate-limit
app.use(cors());
app.use(express.json());

// Health check (used by Render)
app.get('/api/health', (req, res) => res.json({ ok: true }));

// API
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/ai', require('./src/routes/ai'));
app.use('/api/appointments', require('./src/routes/appointments'));
app.use('/api/consultations', require('./src/routes/consultations'));
app.use('/api/surgeries', require('./src/routes/surgeries'));
app.use('/api/admin', require('./src/routes/admin'));
app.use('/api/billing', require('./src/routes/billing'));
app.use('/api', require('./src/routes/services'));
app.use('/api', require('./src/routes/state'));

// Serve the frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.listen(PORT, () => {
  console.log(`Satya HMS running at http://localhost:${PORT}`);
  console.log(`Admin dashboard:      http://localhost:${PORT}/admin.html`);
  if (require('./src/config').admin.isDefault) {
    console.warn('WARNING: using the default admin password. Set ADMIN_USERNAME / ADMIN_PASSWORD in backend/.env');
  }
});
