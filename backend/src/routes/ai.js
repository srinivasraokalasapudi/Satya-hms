const router = require('express').Router();
const ai = require('../services/aiService');

router.post('/match-doctor', (req, res) => {
  res.json(ai.analyzeDoctorFromRecords(req.body.problem));
});

router.post('/consultation-suggestions', (req, res) => {
  const { problem, notes, age, bloodGroup } = req.body;
  res.json({
    clinicalNotes: ai.generateClinicalNotesByAI(problem, { age, bloodGroup }),
    medicines: ai.suggestMedicinesByAI(problem, notes),
    surgeryName: ai.suggestEmergencySurgeryByAI(problem, notes)
  });
});

module.exports = router;
