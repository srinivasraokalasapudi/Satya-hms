// Admin dashboard API. Separate from the patient app: needs its own login + token.
const crypto = require('crypto');
const router = require('express').Router();
const store = require('../db');
const { admin } = require('../config');
const { computeBilling, billTotal, billSubtotal, billDiscount } = require('../services/billingService');

const sessions = new Map();            // token -> expiry (ms)
const TTL = 8 * 60 * 60 * 1000;        // 8 hours

const safeEq = (a, b) => {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const exp = sessions.get(token);
  if (!token || !exp || exp < Date.now()) {
    sessions.delete(token);
    return res.status(401).json({ error: 'Admin login required' });
  }
  next();
}

// Slow down password guessing
const attempts = new Map();            // ip -> { n, until }
router.post('/login', (req, res) => {
  const ip = req.ip;
  const a = attempts.get(ip);
  if (a && a.until > Date.now()) return res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });

  const { username, password } = req.body || {};
  const ok = safeEq(username || '', admin.username) & safeEq(password || '', admin.password);
  if (!ok) {
    const n = (a?.n || 0) + 1;
    attempts.set(ip, { n, until: n >= 5 ? Date.now() + 60000 : 0 });
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  attempts.delete(ip);
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + TTL);
  res.json({ token });
});

router.post('/logout', requireAdmin, (req, res) => {
  sessions.delete((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
  res.json({ ok: true });
});

// Read-only overview. Never resets or changes hospital data.
router.get('/overview', requireAdmin, (req, res) => {
  const db = store.get();
  computeBilling(db);

  const sum = (list, f) => list.reduce((t, x) => t + (f ? f(x) : x.amount), 0);
  const paidBills = db.billing.filter(b => b.paidStatus);
  const unpaidBills = db.billing.filter(b => !b.paidStatus);
  const byMethod = {};
  paidBills.forEach(b => {
    const m = b.paymentMethod || 'Unknown';
    byMethod[m] = (byMethod[m] || 0) + (b.amountPaid || billTotal(b));
  });

  const bills = db.billing.map(b => {
    const patient = db.patients.find(p => p.id === b.patientId);
    const surg = db.surgeries.filter(s => s.patientName === b.patientName);
    return {
      ...b,
      subtotal: billSubtotal(b),
      discount: billDiscount(b),
      total: billTotal(b),
      problem: patient ? patient.problem : '',
      surgeryName: surg.map(s => s.surgeryName).join(', ')
    };
  });

  // One row per paid bill: the dashboard groups these into daily / weekly / monthly / yearly pie charts.
  const payments = bills.filter(b => b.paidStatus && b.paidAt).map(b => ({
    patientName: b.patientName,
    amount: b.amountPaid || b.total,
    method: b.paymentMethod || 'Unknown',
    paidAt: b.paidAt
  }));

  // Who is signed in: the latest login/logout event of each patient
  const last = {};
  db.activity.forEach(ev => { last[ev.name.toLowerCase() + '|' + ev.phone] = ev; });
  const signedIn = Object.values(last).filter(ev => ev.type === 'login');

  res.json({
    generatedAt: new Date().toISOString(),
    stats: {
      patients: db.patients.length,
      signedInPatients: signedIn.length,
      consultationsPending: db.consultations.filter(c => c.status === 'Pending').length,
      consultationsDone: db.consultations.filter(c => c.status !== 'Pending').length,
      surgeriesPending: db.surgeries.filter(s => s.status === 'Pending').length,
      surgeriesCompleted: db.surgeries.filter(s => s.status === 'Completed').length,
      labTests: db.services.bloodTests.length,
      scans: db.services.scans.length,
      pharmacyOrders: db.pharmacy.length,
      revenueCollected: sum(paidBills, b => b.amountPaid || billTotal(b)),
      revenueOutstanding: sum(unpaidBills, billTotal),
      billsPaid: paidBills.length,
      billsUnpaid: unpaidBills.length,
      byMethod
    },
    activity: db.activity.slice(-100).reverse(),
    signedIn,
    doctors: db.doctors,
    surgeons: db.surgeons,
    patients: db.patients,
    consultations: db.consultations,
    surgeries: db.surgeries,
    bloodTests: db.services.bloodTests,
    scans: db.services.scans,
    pharmacy: db.pharmacy,
    bills,
    payments
  });
});

// ---------- Doctors & surgeons: add / update / delete ----------
// :kind is "doctors" or "surgeons"
const KINDS = { doctors: 'D', surgeons: 'S' };

function cleanEntry(kind, body, existing) {
  const name = String(body.name || '').trim().slice(0, 80);
  const specialty = String(body.specialty || '').trim().slice(0, 80);
  const experience = String(body.experience || '').trim().slice(0, 20);
  if (!name) return { error: 'Name is required' };
  if (!specialty) return { error: 'Specialty is required' };
  const fee = Number(kind === 'doctors' ? body.opFee : body.fee);
  if (!Number.isFinite(fee) || fee < 0) return { error: (kind === 'doctors' ? 'OP fee' : 'Surgery fee') + ' must be a number (0 or more)' };
  const entry = { ...(existing || {}), name, specialty, experience: experience || '-' };
  if (kind === 'doctors') { entry.opFee = fee; entry.icon = entry.icon || 'stethoscope'; } else { entry.fee = fee; }
  return { entry };
}

router.post('/:kind(doctors|surgeons)', requireAdmin, (req, res) => {
  const db = store.get();
  const kind = req.params.kind;
  const { entry, error } = cleanEntry(kind, req.body || {});
  if (error) return res.status(400).json({ error });
  entry.id = KINDS[kind].toLowerCase() + Date.now();
  db[kind].push(entry);
  store.save();
  res.json(entry);
});

router.put('/:kind(doctors|surgeons)/:id', requireAdmin, (req, res) => {
  const db = store.get();
  const kind = req.params.kind;
  const i = db[kind].findIndex(x => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Not found' });
  const { entry, error } = cleanEntry(kind, req.body || {}, db[kind][i]);
  if (error) return res.status(400).json({ error });
  db[kind][i] = entry;
  store.save();
  res.json(entry);
});

router.delete('/:kind(doctors|surgeons)/:id', requireAdmin, (req, res) => {
  const db = store.get();
  const kind = req.params.kind;
  const before = db[kind].length;
  db[kind] = db[kind].filter(x => x.id !== req.params.id);
  if (db[kind].length === before) return res.status(404).json({ error: 'Not found' });
  store.save();
  res.json({ ok: true });
});

// Wipe patient records (appointments, bills, orders). Doctors, surgeons and the login log stay.
router.post('/reset', requireAdmin, (req, res) => {
  store.reset();
  res.json({ ok: true });
});

module.exports = router;
