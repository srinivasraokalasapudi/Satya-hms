const router = require('express').Router();
const store = require('../db');
const { snapshot } = require('../services/snapshot');

router.post('/', (req, res) => {
  const db = store.get();
  const b = req.body;
  const name = b.name || 'Patient';
  const doc = b.doctor || (db.doctors[0] && db.doctors[0].name) || 'General Physician';
  const prob = b.problem || 'General Health Consultation';
  const id = `P-${1000 + db.patients.length + 1}`;

  db.patients.push({
    id,
    name,
    phone: b.phone || '9515193331',
    email: b.email,
    dob: b.dob,
    age: parseInt(b.age) || 25,
    bloodGroup: b.bloodGroup,
    problem: prob,
    doctorAssigned: doc,
    opFee: 500,
    status: 'Scheduled'
  });

  db.consultations.push({
    id: `c-${Date.now()}`,
    patientId: id,
    patientName: name,
    doctorName: doc,
    problem: prob,
    status: 'Pending',
    notes: '',
    testsOrdered: [],
    scansOrdered: [],
    medicines: []
  });

  res.json(snapshot());
});

module.exports = router;
