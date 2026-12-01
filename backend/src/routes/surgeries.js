const router = require('express').Router();
const store = require('../db');
const { snapshot } = require('../services/snapshot');
const ai = require('../services/aiService');

// Change the surgeon of a pending surgery (the fee follows the surgeon).
router.post('/:id/surgeon', (req, res) => {
  const db = store.get();
  const s = db.surgeries.find(x => x.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Surgery not found' });
  if (s.status === 'Completed') return res.status(400).json({ error: 'Surgery is already performed' });
  const surgeon = (db.surgeons || []).find(x => x.id === req.body.surgeonId);
  if (!surgeon) return res.status(400).json({ error: 'Please select a valid surgeon' });
  s.surgeonId = surgeon.id;
  s.surgeonName = surgeon.name;
  s.surgeonSpecialty = surgeon.specialty;
  s.amount = Number(surgeon.fee) || s.amount;
  res.json(snapshot());
});

router.post('/:id/perform', (req, res) => {
  const db = store.get();
  const s = db.surgeries.find(x => x.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Surgery not found' });
  if (s.status === 'Completed') return res.json(snapshot());   // never charge the recovery kit twice

  // Surgery with no (or a deleted) surgeon: assign the one related to the problem before operating.
  if (!s.surgeonName || !(db.surgeons || []).some(x => x.id === s.surgeonId)) {
    const patient = db.patients.find(p => p.id === s.patientId);
    const pick = ai.analyzeSurgeonFromRecords(patient?.problem, '', s.doctorName).surgeon;
    if (pick) {
      s.surgeonId = pick.id; s.surgeonName = pick.name; s.surgeonSpecialty = pick.specialty;
      s.amount = Number(pick.fee) || s.amount;
    }
  }

  s.status = 'Completed';
  db.pharmacy.push({
    id: `ph-surg-${Date.now()}`, patientName: s.patientName, doctorName: s.doctorName,
    medicineName: 'Post-Surgery Antibiotics & Recovery Kit', amount: 1500, paid: true
  });
  res.json(snapshot());
});

module.exports = router;
