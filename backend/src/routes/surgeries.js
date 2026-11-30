const router = require('express').Router();
const store = require('../db');
const { snapshot } = require('../services/snapshot');

router.post('/:id/perform', (req, res) => {
  const db = store.get();
  const s = db.surgeries.find(x => x.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Surgery not found' });

  s.status = 'Completed';
  db.pharmacy.push({
    id: `ph-surg-${Date.now()}`, patientName: s.patientName, doctorName: s.doctorName,
    medicineName: 'Post-Surgery Antibiotics & Recovery Kit', amount: 1500, paid: true
  });
  res.json(snapshot());
});

module.exports = router;
