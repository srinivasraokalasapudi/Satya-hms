const router = require('express').Router();
const store = require('../db');
const { snapshot } = require('../services/snapshot');

// Patient login: recorded in the activity log so the admin dashboard shows it.
// Hospital records are NOT wiped any more - the admin dashboard keeps them (admin can reset from there).
router.post('/login', (req, res) => {
  const { name, phone } = req.body;
  if (!name || !phone) return res.status(400).json({ error: 'Name and phone are required' });
  store.logActivity('login', String(name).slice(0, 80), String(phone).slice(0, 20));
  res.json(snapshot());
});

router.post('/logout', (req, res) => {
  const { name, phone } = req.body || {};
  if (name && phone) store.logActivity('logout', String(name).slice(0, 80), String(phone).slice(0, 20));
  res.json({ ok: true });
});

module.exports = router;
