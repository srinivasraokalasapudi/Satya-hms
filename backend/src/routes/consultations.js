const router = require('express').Router();
const store = require('../db');
const { snapshot } = require('../services/snapshot');

// Complete a consultation and route orders to lab, scans, pharmacy and surgery.
router.post('/:id/complete', (req, res) => {
  const db = store.get();
  const c = db.consultations.find(x => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Consultation not found' });

  const { notes, testsOrdered = [], scansOrdered = [], medicinesText, isEmergencySurgery, surgeryName } = req.body;
  const stamp = Date.now();

  c.status = 'Completed';
  c.notes = notes;
  c.testsOrdered = testsOrdered;
  c.scansOrdered = scansOrdered;
  c.medicines = medicinesText ? medicinesText.split(',').map(s => s.trim()) : [];

  testsOrdered.forEach((t, i) => db.services.bloodTests.push({
    id: `bt-${stamp}-${i}`, patientName: c.patientName, testName: t,
    doctorName: c.doctorName, amount: 800, paid: true
  }));

  scansOrdered.forEach((s, i) => db.services.scans.push({
    id: `sc-${stamp}-${i}`, patientName: c.patientName, testName: s,
    doctorName: c.doctorName, amount: 3000, paid: true
  }));

  if (medicinesText) {
    db.pharmacy.push({
      id: `ph-${stamp}`, patientName: c.patientName, doctorName: c.doctorName,
      medicineName: medicinesText, amount: 750, paid: true
    });
  }

  if (isEmergencySurgery) {
    const pat = db.patients.find(p => p.id === c.patientId);
    const age = pat?.age || 25;
    db.surgeries.push({
      id: `surg-${stamp}`, patientId: c.patientId, patientName: c.patientName,
      doctorName: c.doctorName, surgeryName: surgeryName || 'Emergency Surgery',
      age, eligible: age >= 18, amount: 45000,
      date: new Date().toISOString().split('T')[0], status: 'Pending'
    });
  }

  res.json(snapshot());
});

module.exports = router;
