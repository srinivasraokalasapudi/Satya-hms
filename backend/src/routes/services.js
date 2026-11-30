const router = require('express').Router();
const store = require('../db');
const { snapshot } = require('../services/snapshot');

// Lab tests ("blood") and scans
router.post('/services/:type/:id/pay', (req, res) => {
  const db = store.get();
  const list = req.params.type === 'blood' ? db.services.bloodTests
             : req.params.type === 'scan' ? db.services.scans : null;
  if (!list) return res.status(400).json({ error: 'Unknown service type' });
  const item = list.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Service item not found' });
  item.paid = true;
  res.json(snapshot());
});

router.post('/pharmacy/:id/pay', (req, res) => {
  const item = store.get().pharmacy.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Pharmacy item not found' });
  item.paid = true;
  res.json(snapshot());
});

module.exports = router;
