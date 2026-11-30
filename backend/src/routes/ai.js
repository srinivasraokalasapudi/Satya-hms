const router = require('express').Router();
const ai = require('../services/aiService');

router.post('/match-doctor', (req, res) => {
  res.json(ai.analyzeDoctorFromRecords(req.body.problem));
});

// AI surgeon recommendation (used when "Route to Surgery" is ticked)
router.post('/match-surgeon', (req, res) => {
  const { problem, notes } = req.body;
  res.json({
    ...ai.analyzeSurgeonFromRecords(problem, notes),
    surgeryName: ai.suggestEmergencySurgeryByAI(problem, notes)
  });
});

router.post('/consultation-suggestions', (req, res) => {
  const { problem, notes, age, bloodGroup } = req.body;
  const match = ai.analyzeSurgeonFromRecords(problem, notes);
  res.json({
    clinicalNotes: ai.generateClinicalNotesByAI(problem, { age, bloodGroup }),
    medicines: ai.suggestMedicinesByAI(problem, notes),
    surgeryName: ai.suggestEmergencySurgeryByAI(problem, notes),
    surgeon: match.surgeon,
    surgeonReason: match.reason
  });
});

module.exports = router;
